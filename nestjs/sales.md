# Giao dịch lập và duyệt đơn

## Trạng thái và quyền

| Lệnh | Vai trò | Từ | Đến | Ảnh hưởng tồn |
| --- | --- | --- | --- | --- |
| save | Người lập | Chưa có hoặc draft | draft | Không giữ |
| submit | Người lập | Chưa có hoặc draft | submitted | Kiểm tra hiện tại |
| approve | Người duyệt khác người lập | submitted | approved | Giữ toàn bộ |

Mã đơn do ứng dụng sinh trước lần ghi đầu. Phiên bản gửi lên bắt đầu từ 0. Người lập chỉ đọc được đơn của mình. Người duyệt chưa thấy draft. Lịch sử dùng cùng điều kiện đọc, chỉ công bố phiên bản, hành động và thời điểm. Không trả actor, hash, tenant hay mã phiên nội bộ.

## Lưu trữ và chống lặp

Mỗi giao dịch khóa theo cặp tenant và UUID bằng pg_advisory_xact_lock để xử lý cả lần tạo đầu khi chưa có dòng để khóa. Mọi đường ghi đơn phải dùng cùng quy ước. Va chạm hàm băm chỉ khiến hai lệnh chờ nhau, truy vấn vẫn dùng đủ khóa gốc. Dùng ràng buộc duy nhất ở DB và điều kiện version khi ghi.

<!-- example: src/sales/orders.ts -->
```ts
import { Injectable, NotFoundException, PreconditionFailedException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { Actor } from '../identity';
import type { Command, Snapshot } from './command';

type Row = {
  id: string; author: string; version: number; status: 'draft' | 'submitted' | 'approved';
  snapshot: Snapshot; digest: string;
};

export function project(row: Row) {
  const { id, version, status, snapshot } = row;
  const { customerId, lines, attachment, total } = snapshot;
  return { id, version, status, customerId, lines, attachment, total };
}

@Injectable()
export class Orders {
  async lock(tx: EntityManager, tenant: string, id: string) {
    await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [JSON.stringify([tenant, id])]);
  }

  async find(tx: EntityManager, user: Actor, id: string, allowNew = false) {
    const [row] = await tx.query<Row[]>(`SELECT id, author, version, status, snapshot, digest
      FROM sales_orders WHERE tenant=$1 AND id=$2`, [user.tenant, id]);
    if (!row && allowNew) return undefined;
    if (!row || (user.role === 'author' ? row.author !== user.actor : row.status === 'draft')) {
      throw new NotFoundException();
    }
    return row;
  }

  async history(tx: EntityManager, user: Actor, id: string) {
    await this.find(tx, user, id);
    return tx.query<{ version: number; action: string; occurredAt: number }[]>(`
      SELECT version, action, floor(extract(epoch FROM occurred_at)*1000)::float8 AS "occurredAt"
      FROM sales_events WHERE tenant=$1 AND order_id=$2 ORDER BY version`, [user.tenant, id]);
  }

  async save(tx: EntityManager, user: Actor, id: string, command: Command,
    snapshot: Snapshot, digest: string, requestId: string) {
    const status = command.command === 'approve' ? 'approved' : command.command === 'submit' ? 'submitted' : 'draft';
    const [row] = await tx.query<Row[]>(`
      INSERT INTO sales_orders (tenant,id,author,version,status,snapshot,digest)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (tenant,id) DO UPDATE SET
        version=EXCLUDED.version, status=EXCLUDED.status, snapshot=EXCLUDED.snapshot, digest=EXCLUDED.digest
      WHERE sales_orders.version=EXCLUDED.version-1
      RETURNING id, author, version, status, snapshot, digest`,
      [user.tenant, id, user.actor, command.version + 1, status, snapshot, digest]);
    if (!row) throw new PreconditionFailedException();
    await tx.query(`INSERT INTO sales_events (tenant,order_id,version,actor,action,request_id)
      VALUES ($1,$2,$3,$4,$5,$6)`, [user.tenant, id, row.version, user.actor, command.command, requestId]);
    return project(row);
  }
}
```

## Một chủ giao dịch

Sales nhận DTO đã chuẩn hóa từ Zod, xác minh vai trò trước khi tra lệnh đã ghi và tính lại tổng từ bảng giá. Giao dịch khóa đơn, kiểm lại phiên, đọc khách hàng và giá, sau đó mới giữ kho. Làm tròn từng dòng theo VND. Không gửi email hoặc gọi HTTP khi đang giữ khóa DB.

<!-- example: src/sales/service.ts -->
```ts
import { createHash } from 'node:crypto';
import {
  ConflictException, ForbiddenException, Injectable, PreconditionFailedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Identity } from '../identity';
import { Stock } from '../inventory';
import { Directory } from '../mdm';
import type { Command } from './command';
import { Orders, project } from './orders';

@Injectable()
export class Sales {
  constructor(
    private readonly db: DataSource, private readonly identity: Identity,
    private readonly catalog: Directory, private readonly stock: Stock, private readonly orders: Orders,
  ) {}

  directory() {
    const { tenant, scope, role } = this.identity.current();
    return this.db.transaction('REPEATABLE READ', async tx => {
      const result = await this.catalog.list(tx, tenant);
      const stock = await this.stock.read(tx, tenant, result.items.map(row => row.id));
      return { scope, role, ...result, stock };
    });
  }

  async read(id: string) {
    const row = await this.orders.find(this.db.manager, this.identity.current(), id);
    return project(row!);
  }

  history(id: string) {
    return this.orders.history(this.db.manager, this.identity.current(), id);
  }

  change(id: string, input: Command, requestId: string) {
    const user = this.identity.current();
    const { tenant, actor } = user;
    const approve = input.command === 'approve';
    if (user.role !== (approve ? 'approver' : 'author')) throw new ForbiddenException();
    const digest = createHash('sha256').update(JSON.stringify([actor, input])).digest('hex');
    return this.db.transaction('READ COMMITTED', async tx => {
      await this.orders.lock(tx, tenant, id);
      await this.identity.lockSession(tx, user);
      const previous = await this.orders.find(tx, user, id, !approve);
      if (approve && previous?.author === actor) throw new ForbiddenException();
      if (previous?.digest === digest) return project(previous);
      if ((previous?.version ?? 0) !== input.version) throw new PreconditionFailedException();
      if (approve ? previous?.status !== 'submitted' : previous && previous.status !== 'draft') {
        throw new ConflictException('STATE');
      }
      const source = approve ? previous!.snapshot : input.order;
      const { customerId, attachment, lines } = source;
      const prices = await this.catalog.prices(tx, tenant, customerId, lines.map(line => line.id));
      let total = 0;
      for (const line of lines) {
        const price = prices.get(line.id);
        if (price !== line.price) throw new UnprocessableEntityException('PRICE');
        total += Math.round(price * line.quantity * (100 - line.discount) / 100);
      }
      if (approve) await this.stock.reserve(tx, tenant, lines);
      else if (input.command === 'submit') await this.stock.check(tx, tenant, lines);
      return this.orders.save(tx, user, id, input, { customerId, lines, attachment, total }, digest, requestId);
    });
  }
}
```

## Sau commit

Lặp lại lệnh gần nhất với cùng actor và nội dung trả snapshot đã ghi. Cùng phiên bản nhưng đổi nội dung nhận 412. Lệnh cũ hơn cần đọc lại để đối chiếu. Thứ tự dòng có nghĩa trong hợp đồng này. Với hàng đợi gửi lại nhiều lệnh cũ, dùng bảng idempotency riêng theo tenant, actor, khóa lệnh và digest với thời gian giữ đủ dài.

Khi cần phát sự kiện tin cậy, ghi outbox trong cùng transaction. Worker chỉ gửi sau commit, có retry giới hạn, nhận diện event ID và theo dõi backlog. Consumer xử lý lặp theo event ID. Audit ở đây phục vụ truy vết, chưa triển khai chuyển phát sự kiện.

## Nghiệm thu

- [ ] Retry sau mất phản hồi giữ đúng một phiên bản, một sự kiện và một lần giữ kho.
- [ ] Kiểm tra hai lệnh cạnh tranh và rollback khi một dòng thiếu hàng.
- [ ] Giữ nguyên người lập khi người khác duyệt, kiểm tra scope và phiên bản cũ.
