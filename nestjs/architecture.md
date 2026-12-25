# Cấu trúc ứng dụng NestJS

## Phân chia theo nghiệp vụ

`src/app.module.ts` ghép các module. `main.ts` khởi động tiến trình, `app.config.ts` cấu hình HTTP. Đặt code thay đổi cùng nhau trong một module. File `index.ts` ở gốc module là điểm vào công khai. Khi lớn lên, tách controller, use case, store và policy bên trong module, giữ nguyên entry. Không import controller hay bảng nội bộ của module khác từ Sales.

```text
src/
  main.ts
  app.module.ts
  app.config.ts
  configurations/environment.config.ts
  database/
    database.module.ts
    migrations/
      initial.ts
      product.ts
      outbox.ts
      product-audit.ts
      sales-reject.ts
      product-receipt-age.ts
  shared/
    decorators/public.decorator.ts
    diagnostics/failure.ts
    filters/api-errors.filter.ts
  modules/
    identity/
      index.ts
      features/session/session.module.ts
    mdm/
      index.ts
      mdm.module.ts
      features/
        directory/directory.service.ts
        product/
          product.module.ts
          product.controller.ts
          product.service.ts
          product.dto.ts
          product.mapper.ts
          product.entity.ts
          product.repository.ts
    inventory/
      index.ts
      features/stock/stock.module.ts
    sales/
      index.ts
      features/order/
        order.module.ts
        order.controller.ts
        order.command.ts
        order.repository.ts
        order.policy.ts
        order-query.service.ts
        change-order.use-case.ts
  infrastructure/
    health/health.module.ts
    outbox/outbox.module.ts
  integrations/notification/notification.client.ts
  workers/
    outbox.worker.ts
    receipts.worker.ts
```

| Chủ sở hữu | Hợp đồng công khai | Quyết định nội bộ |
| --- | --- | --- |
| Identity | Phiên hiện tại và kiểm tra lại khi ghi | Cách xác thực, thu hồi và lấy tenant |
| MDM | Product và tra cứu khách hàng, hàng hóa, giá | Mã, trạng thái, phiên bản và điều kiện có thể bán |
| Inventory | Xem và giữ số lượng | Khóa dòng, xử lý thiếu hàng |
| Sales | Danh mục cho form, đọc, xử lý lệnh và lịch sử | Vòng đời đơn, quyền bản ghi, bản ghi chống lặp |

Với tính năng mới, xác định ai có quyền thay đổi dữ liệu và thao tác nào cần thành công cùng nhau trước khi tạo thư mục. Giữ phụ thuộc một chiều từ Sales đến MDM và Inventory. Nếu Inventory cũng cần gọi ngược Sales, thử đưa phần điều phối vào một use case ở bên gọi và truyền dữ liệu qua tham số. `forwardRef` có thể giúp chuyển đổi hệ thống cũ, nhưng vẫn cần xác định bên chịu trách nhiệm khi giao dịch lỗi.

| Tình huống | Chọn cách tổ chức | Khi cần xem lại |
| --- | --- | --- |
| CRUD danh mục do một nhóm phụ trách | Controller và service trong một module, thêm store khi truy vấn phức tạp | Nhiều luồng lặp lại quy tắc truy cập hoặc cùng câu truy vấn |
| Phê duyệt có ràng buộc tồn kho | Một use case điều phối, module kho sở hữu cách khóa và cập nhật | Hai module dùng DB khác nhau hoặc cần triển khai độc lập |
| Gửi thông báo sau duyệt | Tách khỏi giao dịch giữ kho, dùng outbox nếu không được mất thông báo | Cần vận hành worker, theo dõi độ trễ và chống gửi trùng |
| Ứng dụng cũ đăng ký nhiều provider ở root | Bắt đầu với một endpoint có test, chuyển provider về module sở hữu và chỉ export dịch vụ cần thiết | Kiểm tra các phụ thuộc vòng và số instance của provider sau khi chuyển |

Nên truyền EntityManager theo tham số cho các thao tác cần chung giao dịch. Mức liên kết này phù hợp khi cùng dùng TypeORM. Với Prisma, truyền transaction client của cùng callback. Nếu có hai engine độc lập, không coi hai callback lồng nhau là một giao dịch.

## Quy ước module và feature

Dùng cây `src/modules/<module>/features/<feature>` thống nhất với [Angular](../angular/project-structure/README.md) và [Next.js](../react/project-structure/README.md). Router và vòng đời của mỗi framework vẫn do host quản lý. Module là ranh giới quyền sở hữu dữ liệu. Feature nhóm những file thường sửa cùng nhau. Không bắt buộc tạo một Nest module cho từng thư mục.

| Mức | Điểm bắt đầu | Khi tách tiếp |
| --- | --- | --- |
| Simple | Controller, service và DTO. Dùng repository sẵn có khi đủ. | Khi cần ánh xạ, lọc theo tenant hoặc truy vấn lặp |
| Standard | Product có entity, mapper, repository và service cạnh nhau | Khi một lệnh có nhiều bước, quyền và điểm rollback |
| Complex | Order tách policy, query, use case và repository | Khi nhiều lệnh có quy trình khác nhau, tách từng use case. Thêm outbox cho tác vụ sau commit cần thử lại |

Tên file dùng kebab-case và hậu tố chỉ vai trò, chẳng hạn `product.repository.ts` và `change-order.use-case.ts`. Tên class dùng PascalCase. Chỉ tạo thư mục `dto/`, `policies/` hay `use-cases/` khi nhóm đã có nhiều file. Đặt unit test cạnh logic hoặc trong `tests/` của feature. Tách HTTP, migration và E2E liên ứng dụng ở cấp dự án.

MUST đi qua `index.ts` khi dùng module khác. Chọn đích danh symbol TypeScript và dùng `exports` của Nest để công bố provider cho DI. Trong cùng module, import file trực tiếp để tránh vòng qua index của chính mình. Không xuất toàn bộ repository hay entity ra ngoài. Chỉ đưa tiện ích độc lập nghiệp vụ vào `shared/`. Không kéo worker hoặc adapter tích hợp vào controller.

Ví dụ public API của ba module bên dưới. MDM công bố tra cứu cho Sales, giữ repository Product bên trong. Sales chỉ cần công bố module cho host.

<!-- example: src/modules/identity/index.ts -->
```ts
export { IdentityModule, Identity, type Actor } from './features/session/session.module';
```

<!-- example: src/modules/inventory/index.ts -->
```ts
export { InventoryModule, Stock } from './features/stock/stock.module';
```

<!-- example: src/modules/sales/index.ts -->
```ts
export { SalesModule } from './features/order/order.module';
```

<!-- example: src/modules/mdm/index.ts -->
```ts
export { MdmModule } from './mdm.module';
export { Directory } from './features/directory/directory.service';
```

## Thư mục cấp dự án

Bố cục gợi ý cho ứng dụng độc lập dưới đây. Chỉ tạo thư mục khi có nội dung. Trong Blueprint, runner nằm tại `validation/nestjs-consumer`. Thư mục `generated/src/` là kết quả trích từ Markdown. Khi dùng cho ứng dụng mới, đặt cây TypeScript ở `src/` và giữ code của dự án trong Git.

```text
backend/
  src/
  test/
    integration/
    e2e/
    fixtures/
  docs/
    architecture/
    decisions/
    api/
  scripts/
  .github/workflows/
  .env.example
  AGENTS.md
  README.md
  eslint.config.mjs
  tsconfig.json
  package.json
  package-lock.json
```

Ghi lệnh cài, build, migration và chạy trong README. `.env.example` chỉ liệt kê tên biến và giá trị mẫu an toàn. Tách seed tham chiếu khỏi fixture tài khoản thử. Chỉ thêm Dockerfile, Compose hoặc cấu hình Nest CLI khi dự án dùng công cụ đó. Hệ thống cũ có thể chuyển từng feature sau khi có test hợp đồng ở cả hai đầu.

## Ghép host

Dùng `SdCoreModule.forRoot` một lần, đặt `ContextService` trong vòng đời request của Core. Không lưu tenant hiện tại trong biến cấp module. Dùng DataSource của host và đăng ký migration tường minh. Mẫu bật migration khi dựng database thử nghiệm. Ở môi trường thật, áp dụng migration bằng một job triển khai riêng trước khi nhận traffic.

<!-- example: src/app.module.ts -->
```ts
import { Module, type DynamicModule } from '@nestjs/common';
import { SdCoreModule } from '@sdcorejs/nestjs';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './infrastructure/health/health.module';
import { IdentityModule } from './modules/identity';
import { MdmModule } from './modules/mdm';
import { SalesModule } from './modules/sales';

@Module({})
export class AppModule {
  static register(url: string): DynamicModule {
    return {
      module: AppModule,
      imports: [
        SdCoreModule.forRoot({
          actionHistory: {
            registerAsHistoryRecorder: false,
            resolveResourceTenant: ({ context, resourceScope }) =>
              typeof resourceScope.tenant === 'string' && resourceScope.tenant === context.tenant
                ? resourceScope.tenant : undefined,
            redactFields: ['price'],
          },
        }),
        DatabaseModule.register(url), HealthModule,
        IdentityModule, MdmModule, SalesModule,
      ],
    };
  }
}
```

<!-- example: src/app.config.ts -->
```ts
import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import type { failure } from './shared/diagnostics/failure';
import { ApiErrors } from './shared/filters/api-errors.filter';

type Log = (row: {
  requestId: string; method: string; route?: string; status: number; durationMs: number;
  error?: ReturnType<typeof failure>;
}) => void;

export async function createApi(url: string, log: Log, migrate = false) {
  if (!/^postgres(ql)?:\/\//.test(url)) throw new Error('PostgreSQL URL required');
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(url), {
    bodyParser: false, abortOnError: false,
  });
  try {
    if (migrate) await app.get(DataSource).runMigrations({ transaction: 'all' });
    app.use((req: import('express').Request, res: import('express').Response, next: () => void) => {
      const requestId = randomUUID();
      const start = performance.now();
      res.setHeader('X-Request-ID', requestId);
      res.setHeader('Cache-Control', 'private, no-store');
      res.once('close', () => log({
        // The route pattern, never the URL: it can carry IDs and search terms.
        requestId, method: req.method, route: req.route?.path,
        status: res.writableFinished ? res.statusCode : 499,
        durationMs: Math.round(performance.now() - start), error: res.locals.failure,
      }));
      next();
    });
    app.useGlobalFilters(new ApiErrors());
    app.useBodyParser('json', { limit: '96kb' });
    return await app.init();
  } catch (error) {
    await app.close();
    throw error;
  }
}
```

## Tích hợp vào dự án

Xem [cấu hình và tác vụ nền](operations.md) cho `main.ts`, cấu hình theo môi trường và worker. Xem [dữ liệu Product](product-data.md) cho DatabaseModule và migration.

Đọc URL qua cấu hình đã kiểm tra của host, gọi `createApi(url, log)` rồi `app.listen`. Bật shutdown hooks cho tiến trình phục vụ lâu dài. [Readiness](operations.md#kiểm-tra-sức-khỏe) kiểm kết nối và trạng thái migration trước khi nhận request. Nếu dùng CLI TypeORM, chia sẻ danh sách migration và tách credential DDL khỏi tài khoản chạy ứng dụng. Chọn pool theo tổng số replica và hạn mức DB. Các timeout trong ví dụ cần điều chỉnh theo số đo.

Với `@sdcorejs/nestjs` 1.4, chọn cách tích hợp theo nghiệp vụ.

| Nhu cầu | Phần Core dùng trong mẫu | Phần host chịu trách nhiệm |
| --- | --- | --- |
| Phiên đăng nhập và quyền Product | `ContextService`, `VerifiedPermissionGuard` | Tra phiên, gán quyền, đối chiếu scope và kiểm lại sau khi chờ khóa |
| Ghi một sản phẩm | `BaseRepository`, `@Scoped`, `updateVersioned` | Chọn trường được sửa, so If-Match, kiểm tồn và mã |
| Ghi nhiều bảng | `runInTransaction` và `AuditLogService` cho Product | Chia sẻ QueryRunner cho sản phẩm, biên nhận và audit. Sales giữ lệnh SQL, khóa kho, lịch sử và outbox trong một giao dịch riêng |
| Truy vấn tùy biến | `ContextService` cung cấp tenant đã xác minh | Gắn tenant vào từng câu SQL, join, query builder và khóa. `@Scoped` chỉ có hiệu lực ở đường gọi qua repository của Core |

Host truyền recorder trực tiếp vào repository cần audit. `resolveResourceTenant` so tenant trên bản ghi với phiên. Mẫu không mở API đọc audit Product. Muốn mở phải cấu hình `authorizeRead` theo tài nguyên và quyền người đọc, giới hạn trường trả về và thời gian lưu. Lịch sử chuyển trạng thái đơn hàng vẫn thuộc Sales.

## Nghiệm thu

- [ ] Khởi tạo Core một lần và kiểm tra module chỉ export dịch vụ cần dùng.
- [ ] Dùng cùng manager trong mọi thao tác thuộc một giao dịch.
- [ ] Tắt synchronize, kiểm soát migration và thời gian chờ.
