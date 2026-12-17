# Hướng dẫn làm việc với Angular

## Phạm vi

Đọc `docs/blueprint/angular/README.md` và tài liệu theo công việc. Dùng bản Blueprint dự án đã chọn. Nếu đường dẫn khác, tra README dự án trước. Kiểm tra Angular, TypeScript, Core UI, alias và scripts theo manifest và lockfile. Không suy API Core chỉ từ tên component.

## Khi review

- Giữ nguyên source. Lần theo route trực tiếp, guard, resolver, injector, service và component. Kiểm tra ai sở hữu dữ liệu và vòng đời provider.
- Xem cả nơi gọi, implementation và test. Kiểm tra quyền route và action, trạng thái lỗi, điều hướng khi có draft, bàn phím và màn hình nhỏ khi liên quan.
- Dẫn file và dòng, cách tái hiện, tác động, mục Blueprint và kiểm tra cần chạy. Tách giả định khỏi phát hiện đã xác nhận.

## Khi triển khai

- Giữ URL, public API, cấu trúc đang hoạt động và thay đổi của người khác. Tôn trọng quyết định của dự án khi khác mẫu minh họa.
- Đặt provider đúng phạm vi, đi qua public entry, giữ ranh giới lazy. Không chuyển service sang root chỉ để hết lỗi DI.
- Kiểm tra DTO thực tế và trạng thái sau thao tác ghi. Bảo vệ dữ liệu chưa lưu khi rời trang. Hủy đăng ký và bỏ qua phản hồi đã hết hiệu lực.

## Kiểm tra trước bàn giao

- [ ] Chạy lệnh thật của dự án theo phạm vi thay đổi. Kiểm tra AOT và bundle khi thay import, route hoặc provider.
- [ ] Báo thay đổi, kết quả đã chạy và phần chưa được kiểm chứng.
