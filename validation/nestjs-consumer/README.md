# Kiểm chứng NestJS và PostgreSQL

Dùng Node 24, tài khoản thường, Linux x64 hoặc môi trường có binary của embedded-postgres tương ứng. [Manifest](package.json) khóa NestJS, TypeScript, Core và PostgreSQL. Ba gói TypeORM, platform-express và BullMQ dùng bản backport đúng peer dependency của [@sdcorejs/nestjs](https://github.com/sdcorejs/sdcorejs-nestjs) theo commit cố định và integrity trong lockfile. Khi nâng Core phải kiểm lại peer, không bỏ kiểm tra dependency.

## Kiểm chứng image từ Markdown

Từ root, sau khi cài dependency, chạy `npm --prefix validation/nestjs-consumer run check:image` trên Linux với Docker và Bash. Lệnh trích [Dockerfile](../../nestjs/operations.md#image-nestjs-tối-giản), build image và kiểm tra Node, UID, thành phần runtime, migration, worker với outbox rỗng, readiness và HTTP 401 khi gọi API thiếu phiên. PostgreSQL chỉ dùng dữ liệu tạm trong mạng nội bộ của bài kiểm thử. Các tiến trình dùng chung tài khoản cho fixture này. Khi triển khai thật, tách tài khoản, quét image phát hành và kiểm tra luồng nâng cấp riêng.

Thêm `-- --scan` để quét cùng image theo ID như job `image` trong CI. Cần Linux x64, Docker socket mặc định, curl, tar và sha256sum. Script đối chiếu checksum Trivy, kiểm tra thời điểm cập nhật dữ liệu trong vòng 24 giờ, revision, gói Debian và hai gói NestJS. Lưu báo cáo JSON, metadata scanner và biên nhận ở `test-results/trivy/`. CI lưu artifact trong 7 ngày. Hậu tố `-dirty` báo có thay đổi cục bộ. `REVIEW_REQUIRED` cần xem xét cả khi chưa có bản vá. CI thành công chỉ xác nhận đã kiểm chứng image và kiểm kê hợp lệ.

## Chạy từ root

```sh
npm ci --prefix validation/nestjs-consumer
npm ls --prefix validation/nestjs-consumer @sdcorejs/nestjs typeorm @nestjs/platform-express bullmq
npm --prefix validation/nestjs-consumer run check
```

[extract.mjs](extract.mjs) lấy TypeScript và cấu hình ESLint từ [nestjs/](../../nestjs/README.md) vào generated/. tsc tạo dist/. Không sửa hoặc commit hai thư mục này. [Bộ HTTP](test/api.test.mjs) chạy trên [PostgreSQL tạm](test/fixture.mjs) qua loopback. Dùng binary từ npm, không tạo user hệ điều hành, không kết nối database ngoài. Khi kết thúc, runner dừng ứng dụng và xóa cluster tạm. Mỗi lần chạy có password DB riêng.

Sau build, `npm --prefix validation/nestjs-consumer run lint` kiểm tra các import bằng cấu hình ESLint trích cùng nguồn. Xem [test kiến trúc](test/architecture.test.mjs), [nâng schema và Product](test/product.test.mjs), [policy, migration, rollback và chuyển phát HTTP](test/operations.test.mjs). Bộ thử khởi động PostgreSQL riêng theo file và dùng địa chỉ loopback cho bên nhận thông báo.

Mẫu có lệnh `migrate`, `start`, `notify` và `prune` sau build. Chỉ trỏ DATABASE_URL vào DB thử nghiệm do bạn quản lý. Chạy migration trước khi start. API mặc định nghe 127.0.0.1 cổng 3000. Host cấp phiên và quyền. Job notify cần NOTIFICATION_URL và NOTIFICATION_TOKEN của receiver thử nghiệm. Xem [vận hành](../../nestjs/operations.md). Bộ test tự tạo phiên, không cần chạy các lệnh này.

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

[Playwright](e2e/order.spec.mjs) dùng bản build trên cổng 4317 và 4321, Nest trên 4330 và PostgreSQL trên cổng ngẫu nhiên. Chạy riêng với các suite frontend khác vì dùng chung cổng. Cookie phiên được tạo từ fixture. Angular dùng gateway cục bộ với cờ --sales-nest, Next.js dùng Server Component và Route Handler. Gateway chuyển tiếp quyền và Product cho cả hai mount. Chạy [Product](e2e/product.spec.mjs) và [Sales](e2e/order.spec.mjs) với PostgreSQL riêng. Xem [ma trận](../../nestjs/testing.md) để biết trường hợp đã kiểm và giới hạn. Bộ SQLite cho từng consumer vẫn chạy độc lập.

Chạy riêng `npm --prefix validation/nestjs-consumer run test:e2e -- -g "Product 101"` từ root sau khi build. Playwright giữ GET chi tiết để đổi phiên ở PostgreSQL trước khi chuyển tiếp, hoặc đổi phiên trước khi bấm thử lại. Chỉ 503 và mất kết nối được mô phỏng. Nest trả 409 và 412 thật. Trong `test-results/`, từng ca có ảnh và `product.json` ghi thứ tự HTTP, phiên bản, trạng thái form và DB. Chỉ so sánh phạm vi phiên, không ghi giá trị.

Host thật phải cấu hình xác thực, TLS, giới hạn request và quyền DB, chạy migration riêng, triển khai giám sát và có quy trình phục hồi. Không xuất bản fixture hoặc dùng tài khoản test làm mặc định.

## Kiểm tra ứng dụng hiện hữu

Sau `npm ci` tại đây và ở API, chạy `node preflight.mjs /path/to/api`. Có thể truyền thêm file client bắt buộc, tính từ API. Xem [hướng dẫn nâng cấp](../../nestjs/migration.md) về phạm vi kiểm, mã thoát và diễn tập quay lui. Công cụ không chạy script của dự án được kiểm tra.
