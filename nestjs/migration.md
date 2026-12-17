# Chuyển ứng dụng NestJS hiện hữu

## Chốt phạm vi

Ghi SHA nguồn, phiên bản Node, Nest, Core, TypeORM và danh sách ứng dụng gọi API. Đọc hướng dẫn của dự án. Chọn một lệnh có kiểm quyền, thay đổi dữ liệu và audit. Lưu kết quả build, contract và test trước khi sửa. Tách PR nâng dependency khỏi việc đổi mô hình phân quyền hoặc schema nếu hai việc có thể triển khai độc lập.

Dùng dữ liệu tổng hợp, database dùng một lần và dịch vụ thử nghiệm. Đừng chạy migration trên môi trường dùng chung trong bước diễn tập.

## Kiểm tra trước khi nâng

Công cụ đọc manifest, lockfile npm và đường dẫn module thực tế. Chạy từ thư mục gốc Blueprint với Node của consumer kiểm chứng. Cài dependency ở dự án đích theo hướng dẫn của dự án trước khi kiểm. Thay đường dẫn API và file bổ sung trong ví dụ.

```sh
npm ci --prefix validation/nestjs-consumer
node validation/nestjs-consumer/preflight.mjs ../app/backend
node validation/nestjs-consumer/preflight.mjs ../app/backend ../portal/src/generated/order.ts
```

Đối số sau thư mục API là các file cần có, tính từ thư mục API. Công cụ chỉ đọc và in JSON. Mã thoát 0 cho biết đã qua kiểm tra tự động, 1 khi có mục trong `problems`, 2 khi không thể đọc đầu vào hoặc môi trường kiểm tra chưa sẵn sàng.

- Đối chiếu `target` với phiên bản Core trong manifest, lock và bản cài. Với NestJS, TypeORM, platform-express và BullMQ, kiểm peer của bản đích, URL backport và đường dẫn thực của package từ cả host lẫn Core. Đồng bộ các pin trước khi tạo lại lockfile. Giữ một bản dùng chung cho DI. Không bỏ qua lỗi peer.
- Kiểm tra các đường dẫn `../tên-repo/src/...` gán trực tiếp hoặc ghép trong vòng lặp `for ... of` trên mảng tên cố định dưới `scripts/`. Chuẩn bị từng checkout ở commit tương thích rồi chạy lệnh kiểm contract thật. Khai báo thêm đường dẫn động bằng đối số. File có mặt vẫn có thể sai nội dung.
- Đọc `review` để rà lại hàm `updateRow` trong repository, generator phụ thuộc declaration của DTO và test ghim phiên bản Core. Đây là gợi ý theo mẫu mã nguồn. Xác nhận bằng TypeScript và test thật. Đối với cờ hành động tùy biến, generator cần xử lý cả mapped type thiếu declaration.
- Chạy riêng cho mỗi npm package có lockfile v2 hoặc v3 tại thư mục API. Với workspace hoist lên thư mục cha, pnpm hoặc Yarn, dùng công cụ của dự án để kiểm cây cài đặt. Đối chiếu lại Node trên image triển khai nếu khác máy chạy lệnh.

## Chuyển từng luồng

Cài lại từ lockfile bằng `npm ci`, chạy lại preflight, build và kiểm tra khác biệt OpenAPI, kiểu client và mã HTTP. Giữ nguyên quy ước phiên bản đang có. Nếu API cũ dùng `version` trong body và 409, chỉ chuyển sang `If-Match` và 412 sau khi các client đã hỗ trợ.

Kiểm tra quyền API từ phiên đã xác minh, scope trong SQL đọc và ghi, quyền theo bản ghi và các cờ `can`. [Tách quyền API và giao diện](identity.md) qua danh mục tường minh. Thử hai tenant trùng mã nghiệp vụ với hai phiên riêng.

Chọn một bên sở hữu giao dịch. [Giữ cùng runner](product.md) cho khóa, tái kiểm quyền, ghi dữ liệu, audit bắt buộc và outbox. Giữ nguyên isolation level và thứ tự khóa. Mock phải mô tả cả vòng đời runner. Bổ sung ca trên PostgreSQL kiểm rollback cùng dữ liệu thật của bài test. Giữ nguyên những luồng đã đáp ứng yêu cầu, kể cả SQL đặc thù.

## Diễn tập quay lui

Chạy bản cũ, tạo dữ liệu và chụp danh sách migration, DTO, phiên bản và audit. Dừng tiến trình, bật bản mới trên cùng database, đọc dữ liệu cũ rồi cập nhật. Thử ghi đồng thời với cùng phiên bản, thu hồi quyền khi chờ khóa và buộc ghi audit thất bại. Đối chiếu số dòng thay đổi và số bản ghi audit. Tách ca tải nặng khỏi nhóm chạy song song nếu tài nguyên ảnh hưởng thời gian xử lý. Ghi nhận cả lần lỗi lẫn lần chạy lại.

Chỉ thử khởi động bản cũ trên dữ liệu mới khi schema và định dạng sự kiện tương thích. Kiểm tra đọc lại dữ liệu, lịch sử và hàng đợi. Nếu chưa tương thích, dừng triển khai và chuẩn bị bản sửa tiến hoặc quy trình phục hồi đã thử nghiệm. Phân biệt quay lại binary với hoàn tác migration.

## Nghiệm thu

- [ ] Chốt SHA, peer, Node, lockfile và tất cả ứng dụng gọi API.
- [ ] So sánh contract, build và test trước và sau khi nâng.
- [ ] Kiểm quyền, cách ly tenant, xung đột khi ghi và rollback khi audit thất bại.
- [ ] Chạy lại client bị ảnh hưởng với backend thật và PostgreSQL thử nghiệm.
- [ ] Ghi rõ dịch vụ mô phỏng, ca chưa chạy và cách khôi phục đã kiểm chứng.
