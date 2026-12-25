# API Product và Sales để kiểm chứng HTTP

Chạy `node --test validation/product-api/*.test.mjs` từ root với Node 24. `node:sqlite` là API tích hợp của Node. Bài thử khởi động HTTP trên loopback với cổng ngẫu nhiên và file SQLite tạm. Thử ghi, khởi động lại từ file đó, đọc lại, kiểm tra ghi đè, cách ly tenant và log. Các bộ trình duyệt dùng cùng adapter với database trong bộ nhớ, danh tính và điều khiển lỗi nằm riêng trong test.

## Dùng độc lập

Đặt `PRODUCT_DB` là đường dẫn SQLite riêng có quyền ghi ngoài repo, chạy `node validation/product-api/server.mjs`. API chỉ lắng nghe trên loopback. Cổng mặc định 4323 đổi được qua `PRODUCT_PORT`. Ban đầu không có tài khoản. Host tin cậy tạo phiên bằng `productApi(db).grant({ token, actor, tenant, write, salesRole, expires })` sau khi xác minh danh tính và quyền thành viên. Dùng mã phiên ngẫu nhiên đủ mạnh, `expires` tính bằng mili giây Unix. Thu hồi bằng DELETE /session trước khi chuyển tenant. Tuyệt đối không đưa mã phiên vào URL hoặc bundle.

- GET /session trả scope công khai cùng cờ read và write. Mọi request dùng Bearer phía server.
- Khi gửi X-Include-View bằng 1, đọc kèm X-View-Scope và X-Can-Write của phiên đã xác thực. POST /products/count dùng cùng PagingReq, chỉ trả total.
- POST /products/search nhận PagingReq cho trường name. SQLite phân trang bằng `LIMIT / OFFSET` và sắp xếp bằng `NOCASE` (chỉ gộp hoa thường ASCII), dùng ID tăng dần khi trùng tên. Tìm chuỗi con theo chữ thường tiếng Việt. Với dữ liệu lớn cần đo chi phí lọc, đếm và offset sâu, cân nhắc cursor và collation theo ngôn ngữ. GET /products/:id trả dữ liệu sửa kèm version.
- POST /products dùng Idempotency-Key dạng UUID và PUT /products/:id dùng If-Match dạng "1".
- GET /products/:id/stock, PUT /products/:id/stock và GET /products/:id/events lần lượt đọc, đặt số lượng tuyệt đối và theo dõi snapshot theo tenant. PUT /products/:id/star đặt trạng thái yêu thích theo tài khoản.

Phần Product phục vụ mẫu React/Next. Angular minh họa GET paging và DTO khác. Hai framework dùng chung phần Sales. Dữ liệu khóa tạo được giữ theo vòng đời database ví dụ. Hệ thống thật cần TTL phù hợp khoảng retry, giao dịch riêng cho xuất nhập kho, chỉ mục và collation ở DB, mã hóa đường truyền, giới hạn kết nối, chia sẻ sự kiện giữa instance và kiểm tra phân quyền theo bản ghi khi nghiệp vụ yêu cầu. Ví dụ phân quyền theo tenant, vai trò và chủ sở hữu. Không dùng server kiểm thử làm dịch vụ công khai.

## Sales

[Adapter Sales](sales.mjs) ghép phiên, danh mục, đơn hàng và số tồn. Host cấp `salesRole` là `author` hoặc `approver` theo thành viên của tenant. Quyền này độc lập với ghi Product. Khởi tạo khách hàng, giá và số lượng theo từng tenant. Tài khoản kiểm thử trong [sales.fixture.mjs](sales.fixture.mjs) chỉ dùng trên loopback.

| Request | Điều kiện |
| --- | --- |
| GET /sales/directory | Danh mục tối đa 500 khách hàng và 500 sản phẩm có giá, `hasMore` khi bị cắt, số tồn và scope công khai |
| GET /sales/directory?order=:id | Như trên, thêm khách hàng và sản phẩm của đơn. Cùng quyền đọc đơn |
| GET /sales/:id | UUID, đúng tenant, chủ đơn hoặc người duyệt được xem đơn đã gửi |
| PUT /sales/:id | Header X-View-Scope đúng phiên. Body có version, command và dữ liệu order khi lập |
| GET /sales/:id/history | Cùng quyền đọc. Chỉ trả phiên bản, thao tác và thời gian |

Lệnh `save` lưu bản nháp hợp lệ. `submit` chốt nội dung. `approve` dùng dữ liệu đã chốt, yêu cầu người duyệt khác người lập. Giá người dùng gửi được đối chiếu với giá ở DB. Một giao dịch giữ đủ số lượng cho từng dòng, cập nhật đơn và thêm audit. Phiên bản đầu vào bắt đầu từ 0. Lặp lại lệnh gần nhất với đúng nội dung trả kết quả đã ghi. Lệnh cũ hơn nhận 412, lúc đó đọc lại theo ID để đối chiếu. 409 chỉ ra phạm vi, trạng thái hoặc tồn không còn phù hợp. Tệp giới hạn 4 KiB text UTF-8, body tối đa 96 KiB. Dùng kho tệp chuyên dụng nếu cần loại tệp khác.

## Chạy đồng thời và truy vết

`node --test validation/product-api/cluster.test.mjs` mở hai tiến trình thật trên cổng ngẫu nhiên với SQLite WAL cùng máy. Test tranh duyệt, kiểm tra SSE, thu hồi phiên rồi khởi động lại một tiến trình. Cuối cùng 12 client chạy 120 request đọc và gửi lại lệnh, báo p50 và p95. Đây là kiểm tra tính đúng đắn dưới tải nhỏ. Không dùng kết quả làm cam kết tốc độ cho hạ tầng khác.

- Xem X-Request-ID trên phản hồi, tìm requestId trong log và trong sales_events. Một lần ghi có một sự kiện, request replay có log mới và không tạo sự kiện mới. Audit lưu ID đơn, tenant, actor, thao tác và phiên bản. Giới hạn quyền đọc DB và thời gian lưu theo chính sách nghiệp vụ.
- SSE đọc snapshot mỗi 500 ms, phát khi đổi giá trị. Giới hạn 100 luồng mỗi tiến trình và tối đa 60 giây mỗi luồng. Theo dõi số kết nối, 429, thời gian chờ DB và tỷ lệ lỗi. Cần cơ chế phân phối riêng khi chạy trên nhiều máy.
- Xem [hướng dẫn vận hành](../../react/nextjs/operations.md#hai-tiến-trình-và-audit) trước khi áp dụng. Không dùng lệnh đặt tồn tuyệt đối của mẫu Product để ghi đè giao dịch giữ kho trong hệ thống thực.
