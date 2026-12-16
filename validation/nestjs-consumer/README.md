# Kiểm chứng NestJS và PostgreSQL

Dùng Node 24, tài khoản thường, Linux x64 hoặc môi trường có binary của embedded-postgres tương ứng. [Manifest](package.json) khóa NestJS, TypeScript, Core và PostgreSQL. Hai gói TypeORM và platform-express dùng bản backport đúng peer dependency của [@sdcorejs/nestjs](https://github.com/sdcorejs/sdcorejs-nestjs) theo commit cố định và integrity trong lockfile. Khi nâng Core phải kiểm lại peer, không bỏ kiểm tra dependency.

## Chạy từ root

```sh
npm ci --prefix validation/nestjs-consumer
npm --prefix validation/nestjs-consumer run check
```

[extract.mjs](extract.mjs) lấy TypeScript từ [nestjs/](../../nestjs/README.md) vào generated/. tsc tạo dist/. Không sửa hoặc commit hai thư mục này. [Bộ HTTP](test/api.test.mjs) chạy trên [PostgreSQL tạm](test/fixture.mjs) qua loopback. Dùng binary từ npm, không tạo user hệ điều hành, không kết nối database ngoài. Khi kết thúc, runner dừng ứng dụng và xóa cluster tạm. Mỗi lần chạy có password DB riêng.

## Tích hợp hai frontend

Sau lệnh check ở trên, chạy tiếp từ root.

```sh
npm ci --prefix validation/angular-consumer
npm ci --prefix validation/nextjs-consumer
(cd validation/nestjs-consumer && npx playwright install chromium)
npm --prefix validation/angular-consumer run build
npm --prefix validation/nextjs-consumer run build
npm --prefix validation/nestjs-consumer run test:e2e
```

[Playwright](e2e/order.spec.mjs) dùng bản build trên cổng 4317 và 4321, Nest trên 4330 và PostgreSQL trên cổng ngẫu nhiên. Chạy riêng với các suite frontend khác vì dùng chung cổng. Cookie phiên được tạo từ fixture. Angular dùng gateway cục bộ với cờ --sales-nest, Next.js dùng Server Component và Route Handler. Không chặn request Sales trong trình duyệt. Xem [ma trận](../../nestjs/testing.md) để biết trường hợp đã kiểm và giới hạn. Bộ SQLite cho từng consumer vẫn chạy độc lập.

Host thật phải cấu hình xác thực, TLS, giới hạn request và quyền DB, chạy migration riêng, triển khai giám sát và có quy trình phục hồi. Không xuất bản fixture hoặc dùng tài khoản test làm mặc định.
