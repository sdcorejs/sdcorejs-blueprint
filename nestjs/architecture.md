# Cấu trúc ứng dụng NestJS

## Phân chia theo nghiệp vụ

`src/app.ts` là điểm ghép ứng dụng. Đặt code thay đổi cùng nhau trong một module. Trong mẫu nhỏ, file `index.ts` công bố module và dịch vụ cho bên gọi. Khi lớn lên, tách controller, use case, store và policy bên trong module, giữ nguyên entry. Không import controller hay bảng nội bộ của module khác từ Sales.

```text
src/
  app.ts
  errors.ts
  database/initial.ts
  identity/index.ts
  mdm/index.ts
  inventory/index.ts
  sales/
    command.ts
    orders.ts
    service.ts
    index.ts
```

| Chủ sở hữu | Hợp đồng công khai | Quyết định nội bộ |
| --- | --- | --- |
| Identity | Phiên hiện tại và kiểm tra lại khi ghi | Cách xác thực, thu hồi và lấy tenant |
| MDM | Tra cứu khách hàng, hàng hóa và giá | Điều kiện có thể bán |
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

## Ghép host

Dùng `SdCoreModule.forRoot` một lần, đặt `ContextService` trong vòng đời request của Core. Không lưu tenant hiện tại trong biến cấp module. Dùng DataSource của host và đăng ký migration tường minh. Mẫu bật migration khi dựng database thử nghiệm. Ở môi trường thật, áp dụng migration bằng một job triển khai riêng trước khi nhận traffic.

<!-- example: src/app.ts -->
```ts
import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Module, type DynamicModule } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SdCoreModule } from '@sdcorejs/nestjs';
import { DataSource } from 'typeorm';
import { InitialSales1780000000000 } from './database/initial';
import { ApiErrors } from './errors';
import { IdentityModule } from './identity';
import { SalesModule } from './sales';

@Module({})
class AppModule {
  static register(url: string): DynamicModule {
    return {
      module: AppModule,
      imports: [
        SdCoreModule.forRoot(),
        TypeOrmModule.forRoot({
          type: 'postgres', url, synchronize: false, retryAttempts: 1,
          migrations: [InitialSales1780000000000],
          extra: { connectionTimeoutMillis: 3000, statement_timeout: 5000, lock_timeout: 3000 },
        }),
        IdentityModule, SalesModule,
      ],
    };
  }
}

type Log = (row: { requestId: string; method: string; status: number; durationMs: number }) => void;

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
        requestId, method: req.method, status: res.writableFinished ? res.statusCode : 499,
        durationMs: Math.round(performance.now() - start),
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

Đọc URL qua cấu hình đã kiểm tra của host, gọi `createApi(url, log)` rồi `app.listen`. Bật shutdown hooks cho tiến trình phục vụ lâu dài. Kiểm tra kết nối và trạng thái migration khi đánh giá readiness. Nếu dùng CLI TypeORM, chia sẻ danh sách migration và tách credential DDL khỏi tài khoản chạy ứng dụng. Chọn pool theo tổng số replica và hạn mức DB. Các timeout trong ví dụ cần điều chỉnh theo số đo.

Phân biệt hai nhu cầu. CRUD đơn giản có thể dùng BaseRepository và cột @Scoped của Core khi đã cấu hình strategy. Lệnh nhiều bảng cần mô tả rõ khóa và phép chuyển trạng thái. Mẫu dùng SQL tham số hóa qua TypeORM, tự lọc tenant trên từng truy vấn. Core cung cấp request context. Không mặc định SQL viết tay nhận bộ lọc tenant của BaseRepository.

## Nghiệm thu

- [ ] Khởi tạo Core một lần và kiểm tra module chỉ export dịch vụ cần dùng.
- [ ] Dùng cùng manager trong mọi thao tác thuộc một giao dịch.
- [ ] Tắt synchronize, kiểm soát migration và thời gian chờ.
