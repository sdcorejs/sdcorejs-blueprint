# Hướng dẫn làm việc với NestJS

## Phạm vi

Đọc `docs/blueprint/nestjs/README.md` và quyết định kiến trúc của dự án. Dùng bản Blueprint đã chọn cho repo này. Nếu đường dẫn khác, tra README dự án trước. Đối chiếu phiên bản Nest, Core, driver, ORM và engine từ manifest và lockfile. Không tự đổi ORM hoặc đưa thêm hạ tầng khi yêu cầu chỉ liên quan một luồng.

## Khi review

- Giữ nguyên source. Lần theo endpoint, guard, DTO, use case, truy vấn và phản hồi. Kiểm tra quyền bản ghi, phạm vi tenant và dữ liệu trả về.
- Với lệnh ghi, xác định ranh giới giao dịch, phiên bản, điều kiện chống lặp và sự kiện sau commit. Kiểm tra đường lỗi, retry và rollback.
- Dẫn file và dòng, tình huống tái hiện, tác động, mục Blueprint tương ứng và cách kiểm tra lại. Phân biệt phát hiện có bằng chứng với giả định.

## Chọn cấu trúc

Đọc `docs/blueprint/nestjs/architecture.md` và `docs/blueprint/nestjs/conventions/eslint.md`. Xác định module sở hữu dữ liệu và feature chịu trách nhiệm. Dùng cấu trúc gọn cho CRUD nhỏ, tách mapper và repository cho truy vấn có quy tắc riêng. Tách policy và use case cho chuyển trạng thái nhiều bước. Đối chiếu public API, Nest exports và chiều phụ thuộc trước khi thêm provider.

## Khi triển khai

- Giữ endpoint và DTO có consumer. Nếu đổi contract, lập phương án tương thích và chuyển đổi trước khi sửa.
- Tách module theo nghiệp vụ. Chỉ dùng phần công khai của module khác. Dùng cùng transaction manager cho các bước cần commit cùng nhau.
- Dùng danh tính đã xác thực và kiểm tra lại quyền tại nơi truy cập dữ liệu. Không dùng fixture cho production.
- Với Core, giữ thứ tự xác minh phiên rồi kiểm quyền. Kiểm tra tenant trên cả SQL viết tay. Dùng cùng QueryRunner cho lệnh ghi, audit và biên nhận.
- Tính `canUpdate` và các cờ `can` theo hành động ở server. Dùng `createdAt`, `updatedAt`, `deletedAt` cho sự kiện và `expiresAt` cho thời hạn. Kiểm tra tên property và cột DB khi nâng phiên bản.
- Đối chiếu paging, tên trường, scope, quyền, Idempotency-Key và If-Match với mọi frontend có dùng API. Thử xung đột phiên bản và thao tác từ tab cũ.
- Khi cần gửi sự kiện sau commit, kiểm tra outbox, ID chống lặp và giới hạn retry. Dùng endpoint thử nghiệm biệt lập cho integration test.
- Tôn trọng chính sách migration của dự án. Không ghi credential, nội dung tệp hoặc tham số nhạy cảm vào log.

## Khi nâng Core

Đọc `docs/blueprint/nestjs/migration.md`. Chạy `validation/nestjs-consumer/preflight.mjs` trong checkout Blueprint với đường dẫn thư mục API. Đối chiếu peer, lockfile, kiểu client và phiên bản đang chạy. Kiểm tra lệnh ghi, quyền và rollback trên database thử nghiệm trước khi đề xuất đổi schema.

## Kiểm tra trước bàn giao

- [ ] Chạy lệnh thật của dự án. Kiểm HTTP, migration, cách ly tenant và ghi đồng thời trên database thử nghiệm phù hợp.
- [ ] Chạy lint ranh giới module và bộ test liên quan. Kiểm tra nâng cấp dữ liệu cũ và E2E cho từng consumer bị ảnh hưởng. Ghi rõ phần dùng fixture.
- [ ] Nêu thay đổi, kiểm tra đã chạy và rủi ro còn mở.
