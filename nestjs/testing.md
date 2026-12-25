# Kiểm thử và vận hành

## Kiểm tra HTTP

Dùng Node 24 và npm theo lockfile. Chạy dưới tài khoản thường. Bộ thử khởi tạo một PostgreSQL riêng trong thư mục tạm, áp dụng migration, tạo dữ liệu cho hai tenant và khởi động Nest trên loopback. Không cần tài khoản cloud hoặc database đang chạy. Không dùng dữ liệu sản xuất để seed.

```sh
npm ci --prefix validation/nestjs-consumer
npm --prefix validation/nestjs-consumer run check
```

Lệnh check đọc trực tiếp Markdown, đối chiếu cây thư mục với trọn bộ TypeScript, build strict, chạy [ESLint](conventions/eslint.md) và test. Unit test cô lập policy và cấu hình. Test hợp đồng kiểm truy vấn GET của Angular và POST của Next.js. Chạy migration từ DB sạch và từ schema Sales đã có giá, số tồn. Thử hai người ghi cùng version, hai lần tạo cùng khóa, hai tenant trùng mã, SKU chưa có giá, sản phẩm ngừng hoạt động và xóa khi còn tồn.

Test dùng controller, guard, Core context, service, TypeORM và driver PostgreSQL thật. Thử hai request trùng mã đơn ở hai tenant, DTO có trường thừa, sai giá, đổi scope, sai vai trò, tự duyệt, ghi lại cùng lệnh và xung đột phiên bản. Đọc lại HTTP và đối chiếu trực tiếp hàng trong DB để bắt lỗi mà thông báo thành công trên UI có thể che khuất.

## Tranh chấp và khôi phục

| Tình huống | Kết quả cần thấy |
| --- | --- |
| Viewer gửi canUpdate và header giả, DTO không hợp lệ | 403 trước khi xử lý DTO. Cùng payload từ editor trả 400 |
| Tenant B sửa sản phẩm có cùng ID với tenant A | Chỉ bản ghi B tăng version. Audit gắn B, đúng request ID và che giá |
| Hai lần tạo, hai lần sửa cùng phiên bản, sau đó xóa mềm | Một CREATE, một UPDATE và một SOFT_DELETE, lần lượt ở version 1, 2, 3 |
| Audit hoặc biên nhận Product không ghi được | Rollback cả ba bảng. Thử lại cùng khóa chỉ tạo một sản phẩm và một audit |
| Mặt hàng mới chưa có dòng tồn | Danh mục vẫn mở được, tồn bằng 0 và gửi đơn nhận 409 |
| Hai lần tạo cùng ID và cùng nội dung | Cùng bản ghi, không thêm phiên bản |
| Hai lệnh duyệt giống nhau | Cùng kết quả, một lần giữ kho và một audit |
| Hai đơn cần 6 sản phẩm mỗi đơn, chỉ còn 9 | Một 200, một 409, còn 3 |
| Sản phẩm thứ hai hết hàng sau khi gửi | Không trừ sản phẩm đầu, đơn vẫn submitted |
| Giữ khóa kho quá 3 giây khi duyệt | 503 với mã BUSY, đơn vẫn submitted. Gửi lại nguyên lệnh thì duyệt được |
| Cạn pool khi đọc và khi lưu đơn mới | 503 với mã BUSY, không có đơn mới. Readiness trả 503, liveness trả 200 |
| Đơn có mặt hàng nằm ngoài 500 dòng của danh mục | Danh mục báo hasMore và vẫn có mặt hàng của đơn. Người duyệt duyệt được từ cả hai giao diện |
| Nâng từ bản chưa có thời điểm tạo khóa | Khóa cũ được giữ thêm một kỳ, bản cũ vẫn ghi được, lệnh dọn chỉ xóa khóa quá hạn |
| Chờ khóa đơn trong khi phiên bị thu hồi | 401, không có bản ghi mới |
| Ghi outbox thất bại khi duyệt | Đơn vẫn submitted, tồn và audit không đổi |
| Bên nhận thông báo trả 503 | Hai worker tranh cùng một sự kiện, thử lại với cùng ID, dừng sau 5 lần |
| Nhập kho sau khi trang đã bật canArchive | Xóa bị từ chối với 409, version giữ nguyên, tải lại thấy canArchive bằng false |
| Tab khác sửa sản phẩm trước khi xóa | 412, người dùng đối chiếu rồi xác nhận lại |
| Ghi audit thất bại | 500 kèm request ID, không lộ chi tiết DB, rollback rồi có thể thử lại |

Khi lỗi có thể đã commit, kiểm tra phiên, đọc đơn và lịch sử theo ID. Khi chưa thấy kết quả, lặp lại nguyên nội dung và version. Đừng đổi UUID chỉ vì timeout. Kiểm tra lỗi 412 trước khi cho phép người dùng thay đổi nội dung.

## Hai giao diện

Cài dependency của ba consumer và Chromium theo [hướng dẫn](../validation/nestjs-consumer/README.md). Từ root, build Angular AOT và Next.js production rồi chạy bộ tích hợp. Lệnh check ở trên đã build Nest.

```sh
npm --prefix validation/angular-consumer run build
npm --prefix validation/nextjs-consumer run build
npm --prefix validation/nestjs-consumer run test:e2e
```

- Phiên thứ nhất mở `/sales/order` ở 390 px, chọn khách hàng, hai SKU, chiết khấu và tệp. Lưu nháp và mở lại bằng UUID. Cùng người lập mở thêm một tab ở ứng dụng còn lại và tăng số lượng Táo từ 2 lên 3. Gửi duyệt ở tab đầu. Lưu từ tab cũ phải nhận 412 và vẫn giữ số lượng 3 trên form.
- Phiên khác mở cùng đơn từ giao diện còn lại, kiểm tra tổng 41.600 VND, nội dung tệp và duyệt. Reload cả hai giao diện. Kiểm tra lịch sử v3, request ID trong audit, số lượng 7 và 5 ở PostgreSQL.
- Đăng xuất ở Next.js và gọi lại Nest để xác nhận 401. Đổi vai trò hai frontend và chạy lại ở tenant thứ hai.

Với Product, thử tạo từ Angular, mở bằng SSR, đổi tên trên Next.js, tìm lại bằng mã và xóa từ Angular. Đổi chiều ở tenant thứ hai, dùng tab cũ xóa để kiểm 412, tải lại và xác nhận xóa trên Next.js. Người chỉ đọc được theo dõi tồn qua SSE, không thấy thao tác ghi. Xác minh trực tiếp version và thời điểm xóa trong DB.

Playwright cấp cookie phiên kiểm thử. Luồng chưa kiểm đăng nhập qua IdP, lưu tệp ngoài, cân bằng tải hoặc nhiều vùng triển khai. Gateway Angular chuyển tiếp Sales, quyền và Product trên hai mount được phép. Hai frontend vẫn có bộ Product độc lập. Worker dùng HTTP cục bộ giả lập bên nhận, không gọi dịch vụ ngoài.

## Quan sát hệ thống

Với Product, đối chiếu `X-Request-ID` với `"action-history"."requestId"`, tenant, actor và version trước/sau thao tác. Lần gửi lại cùng khóa có request ID mới nhưng dùng biên nhận cũ. Trong luồng Angular tạo, Next.js sửa và Angular xóa, kiểm trực tiếp ba sự kiện trong PostgreSQL.

Dùng X-Request-ID trong phản hồi để tìm log cùng status và thời gian xử lý. Với lệnh mới, đối chiếu sales_events.request_id và phiên bản. Replay tạo log mới nhưng không tạo thêm sự kiện. Chỉ cấp quyền đọc audit theo nhiệm vụ và có thời hạn lưu. Không log token, body, giá trị bind hoặc nội dung tệp.

Theo dõi tỷ lệ 401/403 theo thay đổi đăng nhập, 409 theo tồn, 412 theo xung đột, thời gian chờ khóa và pool, p95 theo route mẫu. Khi lỗi tăng, tách thời gian ở gateway, Nest và DB. Đặt ngưỡng cảnh báo từ số đo của dự án. Mẫu hiện ghi log cơ bản, chưa có dashboard hay kiểm thử tải production.

## Nghiệm thu

- [ ] Dựng lại từ lockfile, migration và Markdown trên DB riêng.
- [ ] Chạy giao dịch cạnh tranh, kịch bản lỗi audit và thu hồi phiên.
- [ ] Kiểm tra nâng schema cũ, xóa mềm xung đột và thử lại thông báo với cùng sự kiện.
- [ ] Kiểm tra hai chiều giữa Next.js và Angular cùng một API NestJS.
