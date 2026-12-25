# Cấu hình, tích hợp và tác vụ nền

## Khởi động an toàn

Đọc môi trường tại điểm khởi động, báo tên trường sai và dừng trước khi listen. Secret lấy từ môi trường của host, không ghi URL, token hoặc body vào log. Khi dừng, in thông báo của `StartupError` vì chỉ chứa tên trường. Với lỗi khác, ghi tên, mã lỗi và vị trí theo [quy tắc log lỗi](http.md#mã-lỗi-và-cách-phục-hồi), ví dụ `ECONNREFUSED` khi không kết nối được PostgreSQL. Dùng tài khoản triển khai khi gọi `node dist/main.js migrate`. Sau khi migration hoàn tất, chạy `node dist/main.js` với tài khoản API. Dùng tài khoản worker cho `node dist/main.js notify` và `node dist/main.js prune`, lệnh dọn [khóa tạo sản phẩm](product-data.md#thời-hạn-khóa-tạo-sản-phẩm) quá thời hạn. Mẫu dùng CommonJS trên Node 24, mặc định bind loopback. Đặt TLS và giới hạn lưu lượng tại gateway.

<!-- example: src/configurations/environment.config.ts -->
```ts
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  HOST: z.enum(['127.0.0.1', '0.0.0.0']).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
});

// Messages of this class are printed. Put field names in them, never values.
export class StartupError extends Error { override name = 'StartupError'; }

export function environment(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new StartupError('Invalid configuration: ' + result.error.issues.map(issue => issue.path[0]).join(', '));
  }
  return result.data;
}
```

<!-- example: src/main.ts -->
```ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { createApi } from './app.config';
import { StartupError, environment } from './configurations/environment.config';
import { migrations } from './database/database.module';
import { Outbox } from './infrastructure/outbox/outbox.module';
import { NotificationClient } from './integrations/notification/notification.client';
import { failure } from './shared/diagnostics/failure';
import { deliver } from './workers/outbox.worker';
import { pruneReceipts } from './workers/receipts.worker';

export async function main(env: NodeJS.ProcessEnv, mode = 'serve') {
  const { DATABASE_URL: url, HOST, PORT } = environment(env);
  if (mode === 'serve') {
    const app = await createApi(url, row => console.info(JSON.stringify(row)));
    app.enableShutdownHooks();
    try { await app.listen(PORT, HOST); }
    catch (error) { await app.close(); throw error; }
    return app;
  }
  if (!['migrate', 'notify', 'prune'].includes(mode)) throw new StartupError('Unknown command');
  const db = await new DataSource({ type: 'postgres', url, migrations, synchronize: false,
    extra: { max: 2, connectionTimeoutMillis: 3000, statement_timeout: mode === 'migrate' ? 60000 : 5000 },
  }).initialize();
  try {
    if (mode === 'migrate') await db.runMigrations({ transaction: 'all' });
    else if (mode === 'prune') console.info(JSON.stringify(await pruneReceipts(db)));
    else {
      const client = new NotificationClient(new URL(env.NOTIFICATION_URL ?? ''), env.NOTIFICATION_TOKEN ?? '');
      const result = await deliver(new Outbox(db), client);
      console.info(JSON.stringify(result));
      if (result.failed) throw new StartupError('Notification delivery incomplete');
    }
  } finally { await db.destroy(); }
}

if (require.main === module) {
  main(process.env, process.argv[2]).catch((error: unknown) => {
    const message = error instanceof StartupError ? error.message : undefined;
    console.error(JSON.stringify({ event: 'process_failed', message, ...failure(error) }));
    process.exitCode = 1;
  });
}
```

## Kiểm tra sức khỏe

| Endpoint | Trả lời câu hỏi | Khi không đạt |
| --- | --- | --- |
| `GET /health/live` | Tiến trình còn phục vụ HTTP không | Khởi động lại tiến trình |
| `GET /health/ready` | Có kết nối PostgreSQL và đủ migration chưa | Ngừng chuyển request tới, không khởi động lại |

Không kiểm cơ sở dữ liệu trong liveness. Khi PostgreSQL gián đoạn, khởi động lại mọi tiến trình API chỉ làm tăng tải lúc phục hồi. Readiness so danh sách migration của bản đang chạy với bảng `migrations`, nên bản mới chưa nhận request khi migration chưa xong. Bản cũ vẫn sẵn sàng khi database đã có thêm migration mới. Không gọi `showMigrations()` của TypeORM trong probe, vì hàm này tạo bảng khi thiếu. Tài khoản API chỉ cần quyền đọc bảng `migrations`.

Hai endpoint không cần phiên nên chỉ trả trạng thái chung, không nêu tên migration hoặc lỗi kết nối. Tra nguyên nhân bằng request ID trong log. Không mở `/health` qua gateway công khai.

Readiness dùng chung pool với API nên có thể chờ kết nối tới 3 giây. Đặt thời gian chờ của probe dài hơn mức này. Chỉ ngừng chuyển request sau vài lần không đạt liên tiếp, ví dụ 3 lần cách nhau 10 giây, để một đợt tải ngắn không loại mọi tiến trình cùng lúc.

<!-- example: src/infrastructure/health/health.module.ts -->
```ts
import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Public } from '../../shared/decorators/public.decorator';

@Public()
@Controller('health')
class HealthController {
  constructor(private readonly db: DataSource) {}

  @Get('live')
  live() { return { status: 'ok' }; }

  @Get('ready')
  async ready() {
    const expected = this.db.migrations.map(migration => migration.name ?? migration.constructor.name);
    const applied = await this.db.query<{ name: string }[]>('SELECT name FROM migrations WHERE name=ANY($1)', [expected])
      .catch((cause: unknown) => { throw new ServiceUnavailableException('NOT_READY', { cause }); });
    if (new Set(applied.map(row => row.name)).size < expected.length) throw new ServiceUnavailableException('NOT_READY');
    return { status: 'ok' };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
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

Hai module này tùy nhu cầu. Mẫu không bật lịch chạy hay lưu tệp thật. Xem [quy trình nâng cấp](https://github.com/sdcorejs/sdcorejs-nestjs/blob/v1.4.1/docs/migration-1.4.md) để chọn migration phù hợp và kiểm tra bản sao lưu.

## Image NestJS tối giản

Dùng [Distroless Node.js](https://github.com/GoogleContainerTools/distroless) khi API, migration và worker có thể chạy trực tiếp bằng Node. Bản `nonroot` giảm số gói hệ điều hành cần bảo trì. Image không có shell, npm hay trình quản lý gói. Nếu đang dùng `sh -c`, `npm start`, `cat` hoặc `curl` trong lệnh chạy, probe hoặc rollback, chuyển sang lệnh dạng mảng gọi Node hoặc probe HTTP từ bên ngoài trước khi đổi image.

Ví dụ dưới đây dùng thư mục `validation/nestjs-consumer` sau khi trích nguồn. Khóa phiên bản Node và digest ở cả hai giai đoạn. Chỉ đưa manifest, lockfile, cấu hình TypeScript và nguồn cần build vào build context. `--ignore-scripts` phù hợp với bộ phụ thuộc của ví dụ. Với module native, kiểm tra kiến trúc CPU, ABI của Node, libc và thư viện liên kết trên image cuối. Nếu cần binary ngoài, cân nhắc một dịch vụ riêng hoặc image slim có đủ thư viện và kế hoạch vá.

<!-- example: Dockerfile -->
```dockerfile
FROM node:24.24.0-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS build
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit
COPY tsconfig.json ./
COPY generated/src ./generated/src
RUN ./node_modules/.bin/tsc -p tsconfig.json \
    && npm prune --omit=dev --ignore-scripts --no-audit \
    && chmod -R a=rX dist package.json node_modules

FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe
WORKDIR /srv
ENV NODE_ENV=production PATH="/nodejs/bin:${PATH}"
COPY --from=build /srv/package.json ./
COPY --from=build /srv/node_modules ./node_modules
COPY --from=build /srv/dist ./dist
USER 65532:65532
ENTRYPOINT []
CMD ["node", "dist/main.js"]
```

Distroless Node có sẵn entrypoint. Ví dụ xóa entrypoint và thêm Node vào `PATH` để dùng cùng lệnh `["node", "dist/main.js", "migrate"]` khi ghi đè CMD và khi chạy trực tiếp. Dùng cùng image theo digest cho `migrate`, `notify` và API. Cấp quyền cơ sở dữ liệu riêng theo tiến trình. Giữ thư mục ứng dụng chỉ đọc, cấp vùng ghi tạm có giới hạn khi cần. Kiểm tra quyền đi qua thư mục cha và đọc tệp bằng đúng UID chạy thật. Chỉ đặt `HOST=0.0.0.0` nếu cần nhận kết nối từ ngoài container và đã giới hạn mạng truy cập.

## Kiểm tra image

- Gắn revision lúc build. Quét image cuối theo ID với Trivy, giữ cả gói hệ điều hành và thư viện ứng dụng, kể cả lỗi chưa có bản vá. Lưu báo cáo gốc, phiên bản scanner, thời điểm cập nhật cơ sở dữ liệu và digest của image đã phát hành. Kiểm tra riêng phiên bản Node theo thông báo bảo mật của upstream. Nếu danh sách gói trống bất thường hoặc cơ sở dữ liệu đã cũ, chạy lại trước khi kết luận.
- Đối chiếu theo mã lỗ hổng, gói nguồn và phiên bản. Phân biệt số lần xuất hiện trên các image với số mã riêng biệt. Kiểm tra bản vá theo đúng nhánh phân phối. Tách kết quả chạy scanner khỏi quyết định phát hành. Ghi người duyệt, phạm vi và hạn xem lại cho từng ngoại lệ. Khi có bản vá, cập nhật digest, build, quét và chạy lại E2E.
- Chạy migration trên PostgreSQL tạm, chạy worker với outbox rỗng rồi thử API từ container khác. Trước khi phát hành, kiểm tra thêm nâng cấp từ bản đang chạy, luồng nghiệp vụ và rollback với dữ liệu thử.
- Với dịch vụ OCR đi kèm, tách công cụ build và dữ liệu kiểm thử khỏi image cuối. Giữ thông tin gói nguồn và phiên bản khi tự biên dịch. Khóa checksum dữ liệu ngôn ngữ. Chạy với môi trường tối thiểu của tiến trình phân tích và đối chiếu văn bản, hướng trang, tọa độ trích dẫn trên cùng bộ mẫu mỗi lần đổi thư viện.

## Nghiệm thu

- [ ] Sai cấu hình chặn khởi động và log nêu đúng tên trường. Mất kết nối PostgreSQL để lại mã lỗi.
- [ ] Mất kết nối hoặc thiếu migration làm readiness trả 503, liveness vẫn trả 200. Cả hai không cần phiên và không lộ chi tiết.
- [ ] Migration là job riêng, API không tự đồng bộ schema.
- [ ] Thất bại ghi outbox không để lại thay đổi kho, đơn hay audit.
- [ ] Thử người nhận lỗi, hai worker cạnh tranh, lease hết hạn và ngưỡng dừng tự động.
- [ ] Nếu đóng gói container, kiểm tra API, migration và worker trên cùng image với UID thật. Thử lệnh khởi động, probe và rollback khi không có shell.
- [ ] Đối chiếu báo cáo quét với ID và revision của image. Xác nhận phạm vi kiểm kê, bản vá và quyết định xử lý các lỗi còn lại.
