# Hướng dẫn làm việc với Next.js

## Phạm vi

Đọc `docs/blueprint/react/README.md` và tài liệu trong `docs/blueprint/react/nextjs/` theo công việc. Dùng bản Blueprint mà dự án đã chọn. Nếu đường dẫn khác, tra README dự án trước. Xác nhận router, phiên bản Next.js và React, runtime, cấu hình cache và thư viện UI. Không tự chuyển Pages Router sang App Router.

## Khi review

- Giữ nguyên source. Lần theo URL trực tiếp, HTML ban đầu, hydration, thao tác ở client, ghi dữ liệu và lần đọc tiếp theo.
- Đối chiếu trách nhiệm của route, feature, Server Component, Client Component, Server Action và Route Handler. Kiểm tra quyền từng lần đọc và ghi.
- Kiểm tra scope, cookie, DTO gửi tới client, cache, revalidation, thay đổi phiên và dữ liệu khi quay lại tab.
- Dẫn file và dòng, tác động, mục Blueprint và cách tái hiện. Nêu phần chưa chắc chắn.

## Khi triển khai

- Giữ hợp đồng URL, API, hành vi và thay đổi đang có. Tổ chức feature theo React Foundation. Giữ tương tác ở Client Component nhỏ nhất phù hợp.
- Chọn SSR, SSG hoặc ISR theo độ riêng tư và độ mới của dữ liệu. Không đưa token vào props hoặc cache dùng chung.
- Xử lý loading, empty, lỗi, 404, retry và draft theo luồng. Đối chiếu trạng thái trả về trước khi báo đã lưu.

## Kiểm tra trước bàn giao

- [ ] Chạy các lệnh có thật trong dự án. Ưu tiên build production và test deeplink, hydration, đổi phiên, điều hướng và thao tác ghi liên quan.
- [ ] Báo file đã sửa, kết quả kiểm chứng và giới hạn còn lại.
