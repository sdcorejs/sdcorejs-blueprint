# Giao dịch lập và duyệt đơn

## Trạng thái và quyền

| Lệnh | Vai trò | Từ | Đến | Ảnh hưởng tồn |
| --- | --- | --- | --- | --- |
| save | Người lập | Chưa có hoặc draft | draft | Không giữ |
| submit | Người lập | Chưa có hoặc draft | submitted | Kiểm tra hiện tại |
| approve | Người duyệt khác người lập | submitted | approved | Giữ toàn bộ |
| reject | Người duyệt khác người lập | submitted | draft | Không giữ |

Đơn đã gửi có thể không duyệt được nữa khi giá niêm yết đổi, mặt hàng ngừng bán hoặc thiếu tồn. Người lập cũng không sửa được đơn đang chờ duyệt. Vì vậy cần lệnh `reject` để trả đơn về nháp. Lệnh này không kiểm lại giá và tồn, giữ nguyên nội dung đã gửi và ghi vào lịch sử. Người lập mở lại đơn, sửa rồi gửi lần mới. Nếu cần lý do trả lại, thêm trường có giới hạn độ dài vào lệnh và sự kiện.

Mã đơn do ứng dụng sinh trước lần ghi đầu. Phiên bản gửi lên bắt đầu từ 0. Người lập chỉ đọc được đơn của mình. Người duyệt chưa thấy draft. Lịch sử dùng cùng điều kiện đọc, chỉ công bố phiên bản, hành động và thời điểm. Không trả actor, hash, tenant hay mã phiên nội bộ.

## Lưu trữ và chống lặp

Mỗi giao dịch khóa theo cặp tenant và UUID bằng pg_advisory_xact_lock để xử lý cả lần tạo đầu khi chưa có dòng để khóa. Mọi đường ghi đơn phải dùng cùng quy ước. Va chạm hàm băm chỉ khiến hai lệnh chờ nhau, truy vấn vẫn dùng đủ khóa gốc. Dùng ràng buộc duy nhất ở DB và điều kiện version khi ghi.

<!-- example: src/modules/sales/features/order/order.repository.ts -->
```ts
import { Injectable, NotFoundException, PreconditionFailedException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { Actor } from '../../../identity';
import type { Command, Snapshot } from './order.command';

type Row = {
  id: string; author: string; version: number; status: 'draft' | 'submitted' | 'approved';
  snapshot: Snapshot; digest: string;
};

export function project(row: Row) {
  const { id, version, status, snapshot } = row;
  const { customerId, lines, attachment, total } = snapshot;
  return { id, version, status, customerId, lines, attachment, total };
}

const results = { save: 'draft', submit: 'submitted', approve: 'approved', reject: 'draft' } as const;

@Injectable()
export class OrderRepository {
  async lock(tx: EntityManager, tenant: string, id: string) {
    await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [JSON.stringify([tenant, id])]);
  }

  async find(tx: EntityManager, user: Actor, id: string, allowNew = false, replay?: string) {
    const [row] = await tx.query<Row[]>(`SELECT id, author, version, status, snapshot, digest
      FROM sales_orders WHERE tenant=$1 AND id=$2`, [user.tenant, id]);
    if (!row && allowNew) return undefined;
    // A rejected order is a draft again. Only the caller who repeats that exact command still sees it.
    if (!row || (user.role === 'author' ? row.author !== user.actor
      : row.status === 'draft' && row.digest !== replay)) {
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
    const [row] = await tx.query<Row[]>(`
      INSERT INTO sales_orders (tenant,id,author,version,status,snapshot,digest)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (tenant,id) DO UPDATE SET
        version=EXCLUDED.version, status=EXCLUDED.status, snapshot=EXCLUDED.snapshot, digest=EXCLUDED.digest
      WHERE sales_orders.version=EXCLUDED.version-1
      RETURNING id, author, version, status, snapshot, digest`,
      [user.tenant, id, user.actor, command.version + 1, results[command.command], snapshot, digest]);
    if (!row) throw new PreconditionFailedException();
    await tx.query(`INSERT INTO sales_events (tenant,order_id,version,actor,action,request_id)
      VALUES ($1,$2,$3,$4,$5,$6)`, [user.tenant, id, row.version, user.actor, command.command, requestId]);
    return project(row);
  }
}
```

## Một chủ giao dịch

Sales nhận DTO đã chuẩn hóa từ Zod, xác minh vai trò trước khi tra lệnh đã ghi và tính lại tổng từ bảng giá. Giao dịch khóa đơn, kiểm lại phiên, đọc khách hàng và giá, sau đó mới giữ kho. Làm tròn từng dòng theo VND. Không gửi email hoặc gọi HTTP khi đang giữ khóa DB.

<!-- example: src/modules/sales/features/order/change-order.use-case.ts -->
```ts
import { createHash } from 'node:crypto';
import {
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Identity } from '../../../identity';
import { Stock } from '../../../inventory';
import { Directory } from '../../../mdm';
import type { Command } from './order.command';
import { OrderRepository, project } from './order.repository';
import { OrderPolicy } from './order.policy';
import { Outbox } from '../../../../infrastructure/outbox/outbox.module';

@Injectable()
export class ChangeOrder {
  constructor(
    private readonly db: DataSource, private readonly identity: Identity,
    private readonly catalog: Directory, private readonly stock: Stock, private readonly orders: OrderRepository,
    private readonly policy: OrderPolicy, private readonly outbox: Outbox,
  ) {}

  execute(id: string, input: Command, requestId: string) {
    const user = this.identity.forSales();
    const { tenant, actor } = user;
    const approve = input.command === 'approve';
    this.policy.requireRole(user, input);
    const digest = createHash('sha256').update(JSON.stringify([actor, input])).digest('hex');
    return this.db.transaction('READ COMMITTED', async tx => {
      await this.orders.lock(tx, tenant, id);
      await this.identity.lockSession(tx, user);
      const previous = await this.orders.find(tx, user, id, user.role === 'author', digest);
      this.policy.checkOwner(user, input, previous);
      if (previous?.digest === digest) return project(previous);
      this.policy.transition(input, previous);
      // Prices and stock may have changed since submission. Rejecting must still work.
      if (input.command === 'reject') {
        return this.orders.save(tx, user, id, input, previous!.snapshot, digest, requestId);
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
      const saved = await this.orders.save(tx, user, id, input, { customerId, lines, attachment, total }, digest, requestId);
      if (approve) await this.outbox.enqueue(tx, { tenant, orderId: id, version: saved.version, eventId: requestId });
      return saved;
    });
  }
}
```

## Policy và truy vấn

Policy chỉ quyết định quyền và chuyển trạng thái, không mở giao dịch. Kiểm quyền trước khi trả kết quả của lệnh lặp. So version sau khi đối chiếu lệnh lặp để retry không bị nhầm với xung đột. Query service đọc danh mục và tồn theo cùng snapshot. Khi có mã đơn, kiểm quyền đọc đơn trước rồi mới thêm khách hàng và mặt hàng của đơn vào [danh mục](persistence.md#tra-cứu-mdm). Repository kiểm tra quyền bản ghi cho cả chi tiết và lịch sử.

<!-- example: src/modules/sales/features/order/order.policy.ts -->
```ts
import { ConflictException, ForbiddenException, Injectable, PreconditionFailedException } from '@nestjs/common';
import type { Actor } from '../../../identity';
import type { Command } from './order.command';

type Current = { author: string; version: number; status: 'draft' | 'submitted' | 'approved' };
const decides = (input: Command) => input.command === 'approve' || input.command === 'reject';

@Injectable()
export class OrderPolicy {
  requireRole(user: Actor, input: Command) {
    if (user.role !== (decides(input) ? 'approver' : 'author')) throw new ForbiddenException();
  }

  checkOwner(user: Actor, input: Command, current?: Current) {
    if (decides(input) && current?.author === user.actor) throw new ForbiddenException();
  }

  transition(input: Command, current?: Current) {
    if ((current?.version ?? 0) !== input.version) throw new PreconditionFailedException();
    if (decides(input) ? current?.status !== 'submitted' : current && current.status !== 'draft') {
      throw new ConflictException('STATE');
    }
  }
}
```

<!-- example: src/modules/sales/features/order/order-query.service.ts -->
```ts
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Identity } from '../../../identity';
import { Stock } from '../../../inventory';
import { Directory } from '../../../mdm';
import { OrderRepository, project } from './order.repository';

@Injectable()
export class OrderQueryService {
  constructor(
    private readonly db: DataSource, private readonly identity: Identity,
    private readonly catalog: Directory, private readonly stock: Stock, private readonly orders: OrderRepository,
  ) {}

  directory(orderId?: string) {
    const user = this.identity.forSales();
    const { tenant, scope, role } = user;
    return this.db.transaction('REPEATABLE READ', async tx => {
      const order = orderId ? await this.orders.find(tx, user, orderId) : undefined;
      const result = await this.catalog.list(tx, tenant, order?.snapshot);
      const stock = await this.stock.read(tx, tenant, result.items.map(row => row.id));
      return { scope, role, ...result, stock };
    });
  }

  async read(id: string) {
    const row = await this.orders.find(this.db.manager, this.identity.forSales(), id);
    return project(row!);
  }

  history(id: string) {
    return this.orders.history(this.db.manager, this.identity.forSales(), id);
  }
}
```

## Sau commit

Lặp lại lệnh gần nhất với cùng actor và nội dung trả snapshot đã ghi. Cùng phiên bản nhưng đổi nội dung nhận 412. Lệnh cũ hơn cần đọc lại để đối chiếu. Thứ tự dòng có nghĩa trong hợp đồng này. Với hàng đợi gửi lại nhiều lệnh cũ, dùng bảng idempotency riêng theo tenant, actor, khóa lệnh và digest với thời gian giữ đủ dài.

Khi cần phát sự kiện tin cậy, ghi outbox trong cùng transaction. Worker chỉ gửi sau commit, có retry giới hạn, nhận diện event ID và theo dõi backlog. Consumer xử lý lặp theo event ID. Mẫu ghi sự kiện duyệt đúng một lần vào [outbox](operations.md) và kiểm thử worker với dịch vụ nhận cục bộ. Audit giữ lịch sử nghiệp vụ độc lập với số lần chuyển phát.

## Nghiệm thu

- [ ] Kiểm policy riêng, kiểm giao dịch qua HTTP và xác minh rollback nếu ghi outbox thất bại.
- [ ] Retry sau mất phản hồi giữ đúng một phiên bản, một sự kiện và một lần giữ kho.
- [ ] Kiểm tra hai lệnh cạnh tranh và rollback khi một dòng thiếu hàng.
- [ ] Giữ nguyên người lập khi người khác duyệt, kiểm tra scope và phiên bản cũ.
- [ ] Đổi giá sau khi gửi rồi trả đơn. Người lập sửa giá, gửi lại và người duyệt duyệt được.
