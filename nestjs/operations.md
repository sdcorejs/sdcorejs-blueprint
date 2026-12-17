# Cấu hình, tích hợp và tác vụ nền

## Khởi động an toàn

Đọc môi trường tại điểm khởi động, báo tên trường sai và dừng trước khi listen. Secret lấy từ môi trường của host, không ghi URL, token hoặc body vào log. Dùng tài khoản triển khai khi gọi `node dist/main.js migrate`. Sau khi migration hoàn tất, chạy `node dist/main.js` với tài khoản API và `node dist/main.js notify` với tài khoản worker. Mẫu dùng CommonJS trên Node 24, mặc định bind loopback. Đặt TLS và giới hạn lưu lượng tại gateway.

<!-- example: src/configurations/environment.config.ts -->
```ts
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  HOST: z.enum(['127.0.0.1', '0.0.0.0']).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
});

export function environment(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new Error('Invalid configuration: ' + result.error.issues.map(issue => issue.path[0]).join(', '));
  }
  return result.data;
}
```

<!-- example: src/main.ts -->
```ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { createApi } from './app.config';
import { environment } from './configurations/environment.config';
import { migrations } from './database/database.module';
import { Outbox } from './infrastructure/outbox/outbox.module';
import { NotificationClient } from './integrations/notification/notification.client';
import { deliver } from './workers/outbox.worker';

export async function main(env: NodeJS.ProcessEnv, mode = 'serve') {
  const { DATABASE_URL: url, HOST, PORT } = environment(env);
  if (mode === 'serve') {
    const app = await createApi(url, row => console.info(JSON.stringify(row)));
    app.enableShutdownHooks();
    try { await app.listen(PORT, HOST); }
    catch (error) { await app.close(); throw error; }
    return app;
  }
  if (mode !== 'migrate' && mode !== 'notify') throw new Error('Unknown command');
  const db = await new DataSource({ type: 'postgres', url, migrations, synchronize: false,
    extra: { max: 2, connectionTimeoutMillis: 3000, statement_timeout: mode === 'notify' ? 5000 : 60000 },
  }).initialize();
  try {
    if (mode === 'migrate') await db.runMigrations({ transaction: 'all' });
    else {
      const client = new NotificationClient(new URL(env.NOTIFICATION_URL ?? ''), env.NOTIFICATION_TOKEN ?? '');
      const result = await deliver(new Outbox(db), client);
      console.info(JSON.stringify(result));
      if (result.failed) throw new Error('Notification delivery incomplete');
    }
  } finally { await db.destroy(); }
}

if (require.main === module) {
  main(process.env, process.argv[2]).catch(() => {
    console.error('Startup or job failed. Check configuration and deployment logs.');
    process.exitCode = 1;
  });
}
```

## Outbox và chủ giao dịch

Khi duyệt, Sales ghi lệnh chuyển phát cùng giao dịch với kho, đơn và audit. Lỗi ở bất kỳ bước nào đều rollback cả bốn. Ghi payload tối thiểu với tenant, ID đơn, phiên bản và ID sự kiện duyệt. Ràng buộc duy nhất chặn sự kiện trùng. Không dùng bảng audit làm hàng đợi. Chỉ cần cơ chế này khi sự kiện phải được chuyển phát sau commit.

<!-- example: src/database/migrations/outbox.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Outbox1780000002000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      CREATE TABLE approval_outbox (
        event_id uuid PRIMARY KEY, tenant text NOT NULL, order_id uuid NOT NULL, version integer NOT NULL,
        attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
        available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        lease uuid, delivered_at timestamptz,
        UNIQUE(tenant,order_id,version),
        FOREIGN KEY (tenant,order_id,version) REFERENCES sales_events(tenant,order_id,version)
      );
      CREATE INDEX approval_ready ON approval_outbox(available_at,event_id)
        WHERE delivered_at IS NULL AND attempts<5;
    `);
  }

  async down() { throw new Error('Preserve undelivered events before rollback.'); }
}
```

<!-- example: src/infrastructure/outbox/outbox.module.ts -->
```ts
import { randomUUID } from 'node:crypto';
import { Injectable, Module } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

export type Approval = { tenant: string; orderId: string; version: number; eventId: string };
type Claim = Approval & { lease: string };

@Injectable()
export class Outbox {
  constructor(private readonly db: DataSource) {}

  async enqueue(tx: EntityManager, event: Approval) {
    await tx.query('INSERT INTO approval_outbox(tenant,order_id,version,event_id) VALUES($1,$2,$3,$4)',
      [event.tenant, event.orderId, event.version, event.eventId]);
  }

  async claim(): Promise<Claim | undefined> {
    const [row] = await this.db.query<Claim[]>(`WITH candidate AS (
        SELECT event_id FROM approval_outbox
        WHERE delivered_at IS NULL AND attempts<5 AND available_at<=now()
        ORDER BY available_at,event_id LIMIT 1 FOR UPDATE SKIP LOCKED
      ), claimed AS (
        UPDATE approval_outbox SET lease=$1, attempts=attempts+1, available_at=now()+interval '30 seconds'
        WHERE event_id IN (SELECT event_id FROM candidate)
        RETURNING tenant,order_id AS "orderId",version,event_id AS "eventId",lease
      ) SELECT * FROM claimed`, [randomUUID()]);
    return row;
  }

  async settle(claim: Claim, ok: boolean) {
    const rows = await this.db.query(`WITH finished AS (
        UPDATE approval_outbox SET lease=NULL,
          delivered_at=CASE WHEN $4 THEN clock_timestamp() ELSE NULL END,
          available_at=now()+make_interval(secs => power(2,attempts))
        WHERE tenant=$1 AND event_id=$2 AND lease=$3 AND delivered_at IS NULL
        RETURNING event_id
      ) SELECT * FROM finished`, [claim.tenant, claim.eventId, claim.lease, ok]);
    return rows.length === 1;
  }
}

@Module({ providers: [Outbox], exports: [Outbox] })
export class OutboxModule {}
```

## Tích hợp và thử lại

Chỉ cấu hình NOTIFICATION_URL từ host tin cậy. Dùng HTTPS và NOTIFICATION_TOKEN riêng, giới hạn egress ở hạ tầng. Ví dụ cho phép HTTP đến 127.0.0.1 phục vụ kiểm thử. Không nhận URL từ dữ liệu đơn. Mã 2xx xác nhận bên nhận đã lưu sự kiện. Bên nhận cần chống lặp theo Idempotency-Key trước khi tạo tác dụng phụ.

<!-- example: src/integrations/notification/notification.client.ts -->
```ts
import type { Approval } from '../../infrastructure/outbox/outbox.module';

export class NotificationClient {
  constructor(private readonly url: URL, private readonly token: string) {
    const local = url.protocol === 'http:' && url.hostname === '127.0.0.1';
    if ((!local && url.protocol !== 'https:') || url.username || url.password || !token.trim()) {
      throw new Error('Invalid notification configuration');
    }
  }

  async send(event: Approval) {
    const response = await fetch(this.url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + this.token,
        'Idempotency-Key': event.eventId },
      body: JSON.stringify({ type: 'order.approved', ...event }),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error('Delivery rejected');
  }
}
```

## Worker định kỳ

Mỗi lần chạy xử lý tối đa 20 lượt. Hẹn giờ từ scheduler bên ngoài. Mỗi claim là một câu SQL nguyên tử trên DB, sau đó mới gọi HTTP. Hai worker dùng SKIP LOCKED. Job hệ thống đọc nhiều tenant bằng quyền giới hạn trên bảng outbox, mỗi lần xác nhận ràng buộc tenant, event ID và lease. Worker cũ không thể xác nhận thay worker mới.

Khi bị gián đoạn sau khi gửi và trước khi xác nhận, lease hết hạn sau 30 giây và sự kiện có thể được gửi lại. Khi nhận lỗi, thử lại sau 2, 4, 8 và 16 giây tính từ lần thất bại, tùy lịch chạy. Dừng tự động sau 5 lần. Theo dõi số lần thất bại, tuổi sự kiện chưa gửi và bản ghi hết lượt sau khi lease hết hạn. Đối chiếu bên nhận trước khi mở lại cùng ID. Không cam kết chuyển phát đúng một lần hay đúng thứ tự giữa các đơn.

<!-- example: src/workers/outbox.worker.ts -->
```ts
import type { Outbox } from '../infrastructure/outbox/outbox.module';
import type { NotificationClient } from '../integrations/notification/notification.client';

export async function deliver(outbox: Outbox, client: Pick<NotificationClient, 'send'>) {
  const result = { delivered: 0, failed: 0 };
  for (let i = 0; i < 20; i++) {
    const claim = await outbox.claim();
    if (!claim) break;
    const { lease, ...event } = claim;
    let ok = false;
    try {
      await client.send(event);
      ok = true;
    } catch {
      // Do not log headers, secrets or the payload.
    }
    const settled = await outbox.settle(claim, ok);
    if (settled && ok) result.delivered++;
    else result.failed++;
  }
  return result;
}
```

## Tác vụ và tệp trong Core

Mẫu Sales cần lưu thông báo cùng lúc duyệt đơn nên dùng outbox và gửi lại với cùng mã sự kiện. Khi bổ sung cron độc lập như dọn phiên hết hạn, dùng `JobRunService.runExclusive` với khóa theo tenant và kỳ chạy. Gia hạn lease cho việc dài, ngừng ghi khi mất lease, thiết kế thao tác có thể thử lại. Với hệ thống cũ, dừng worker, chờ các lần chạy RUNNING kết thúc rồi áp dụng `JobRunLease1797100000000` trong giao dịch trước khi khởi động worker mới.

Mẫu Sales hiện chỉ lưu tham chiếu tệp theo hợp đồng của đơn. Khi bổ sung upload thực, dùng `FileStorageService` và `FileAttachment`. Kiểm quyền trên cả tài nguyên và tệp trước khi gắn, đọc hoặc tháo. Gắn liên kết cùng giao dịch lưu đơn và chỉ dọn tệp khi không còn liên kết. Phân biệt `uploadExpiresAt` và `urlExpiresAt`. Nếu đã dùng bảng uploaded_file, áp dụng `FileAttachments1797100000002` kể cả khi chưa bật chức năng gắn nhiều tệp.

Hai module này tùy nhu cầu. Mẫu không bật lịch chạy hay lưu tệp thật. Xem [quy trình nâng cấp](https://github.com/sdcorejs/sdcorejs-nestjs/blob/v1.4.0/docs/migration-1.4.md) để chọn migration phù hợp và kiểm tra bản sao lưu.

## Nghiệm thu

- [ ] Sai cấu hình chặn khởi động. Migration là job riêng, API không tự đồng bộ schema.
- [ ] Thất bại ghi outbox không để lại thay đổi kho, đơn hay audit.
- [ ] Thử người nhận lỗi, hai worker cạnh tranh, lease hết hạn và ngưỡng dừng tự động.
