# Kiểm thử và vận hành

## Kiểm tra HTTP

Dùng Node 24 và npm theo lockfile. Chạy dưới tài khoản thường. Bộ thử khởi tạo một PostgreSQL riêng trong thư mục tạm, áp dụng migration, tạo dữ liệu cho hai tenant và khởi động Nest trên loopback. Không cần tài khoản cloud hoặc database đang chạy. Không dùng dữ liệu sản xuất để seed.

```sh
npm ci --prefix validation/nestjs-consumer
npm --prefix validation/nestjs-consumer run check
```

Test dùng controller, guard, Core context, service, TypeORM và driver PostgreSQL thật. Thử hai request trùng mã đơn ở hai tenant, DTO có trường thừa, sai giá, đổi scope, sai vai trò, tự duyệt, ghi lại cùng lệnh và xung đột phiên bản. Đọc lại HTTP và đối chiếu trực tiếp hàng trong DB để bắt lỗi mà thông báo thành công trên UI có thể che khuất.

## Tranh chấp và khôi phục

| Tình huống | Kết quả cần thấy |
| --- | --- |
| Mặt hàng mới chưa có dòng tồn | Danh mục vẫn mở được, tồn bằng 0 và gửi đơn nhận 409 |
| Hai lần tạo cùng ID và cùng nội dung | Cùng bản ghi, không thêm phiên bản |
| Hai lệnh duyệt giống nhau | Cùng kết quả, một lần giữ kho và một audit |
| Hai đơn cần 6 sản phẩm mỗi đơn, chỉ còn 9 | Một 200, một 409, còn 3 |
| Sản phẩm thứ hai hết hàng sau khi gửi | Không trừ sản phẩm đầu, đơn vẫn submitted |
| Chờ khóa đơn trong khi phiên bị thu hồi | 401, không có bản ghi mới |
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

Playwright cấp cookie phiên kiểm thử. Luồng chưa kiểm đăng nhập qua IdP, lưu tệp ngoài, cân bằng tải hoặc nhiều vùng triển khai. Server Angular kiểm thử chỉ chuyển tiếp Sales. Các API Product của từng frontend có bộ kiểm chứng riêng.

## Quan sát hệ thống

Dùng X-Request-ID trong phản hồi để tìm log cùng status và thời gian xử lý. Với lệnh mới, đối chiếu sales_events.request_id và phiên bản. Replay tạo log mới nhưng không tạo thêm sự kiện. Chỉ cấp quyền đọc audit theo nhiệm vụ và có thời hạn lưu. Không log token, body, giá trị bind hoặc nội dung tệp.

Theo dõi tỷ lệ 401/403 theo thay đổi đăng nhập, 409 theo tồn, 412 theo xung đột, thời gian chờ khóa và pool, p95 theo route mẫu. Khi lỗi tăng, tách thời gian ở gateway, Nest và DB. Đặt ngưỡng cảnh báo từ số đo của dự án. Mẫu hiện ghi log cơ bản, chưa có dashboard hay kiểm thử tải production.

## Nghiệm thu

- [ ] Dựng lại từ lockfile, migration và Markdown trên DB riêng.
- [ ] Chạy giao dịch cạnh tranh, kịch bản lỗi audit và thu hồi phiên.
- [ ] Kiểm tra hai chiều giữa Next.js và Angular cùng một API NestJS.
