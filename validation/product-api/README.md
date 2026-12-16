# API Product để kiểm chứng HTTP

Chạy `node --test validation/product-api/api.test.mjs` từ root với Node 24. `node:sqlite` là API tích hợp của Node. Bài thử khởi động HTTP trên loopback với cổng ngẫu nhiên và file SQLite tạm. Thử ghi, khởi động lại từ file đó, đọc lại, kiểm tra ghi đè, cách ly tenant và log. Các bộ trình duyệt dùng cùng adapter với database trong bộ nhớ, danh tính và điều khiển lỗi nằm riêng trong test.

## Dùng độc lập

Đặt `PRODUCT_DB` là đường dẫn SQLite riêng có quyền ghi ngoài repo, chạy `node validation/product-api/server.mjs`. API chỉ lắng nghe tại 127.0.0.1:4323, mặc định không có tài khoản. Host tin cậy tạo phiên bằng `productApi(db).grant({ token, actor, tenant, write, expires })` sau khi xác minh danh tính và quyền thành viên. Dùng mã phiên ngẫu nhiên đủ mạnh, `expires` tính bằng mili giây Unix. Thu hồi bằng DELETE /session trước khi chuyển tenant. Tuyệt đối không đưa mã phiên vào URL hoặc bundle.

- GET /session trả scope công khai cùng cờ read và write. Mọi request dùng Bearer phía server.
- POST /products/search nhận PagingReq cho trường name. SQLite phân trang bằng `LIMIT / OFFSET` và sắp xếp bằng `NOCASE` (chỉ gộp hoa thường ASCII), dùng ID tăng dần khi trùng tên. Tìm chuỗi con theo chữ thường tiếng Việt. Với dữ liệu lớn cần đo chi phí lọc, đếm và offset sâu, cân nhắc cursor và collation theo ngôn ngữ. GET /products/:id trả dữ liệu sửa kèm version.
- POST /products dùng Idempotency-Key dạng UUID và PUT /products/:id dùng If-Match dạng "1".
- GET /products/:id/stock, PUT /products/:id/stock và GET /products/:id/events lần lượt đọc, đặt số lượng tuyệt đối và theo dõi snapshot theo tenant. PUT /products/:id/star đặt trạng thái yêu thích theo tài khoản.

Hợp đồng này phục vụ mẫu React/Next. Angular minh họa GET paging và DTO khác. Dữ liệu khóa tạo được giữ theo vòng đời database ví dụ. Hệ thống thật cần TTL phù hợp khoảng retry, giao dịch riêng cho xuất nhập kho, chỉ mục và collation ở DB, mã hóa đường truyền, giới hạn kết nối, chia sẻ sự kiện giữa instance và kiểm tra phân quyền theo bản ghi khi nghiệp vụ yêu cầu. Ví dụ đơn tiến trình phân quyền theo tenant, vai trò và chủ sở hữu yêu thích. Không dùng server kiểm thử làm dịch vụ công khai.
