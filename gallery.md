# Ảnh và dữ liệu kiểm chứng Blueprint #28 với npm 22.3.15

[Báo cáo](README.md) · [CI](ci/results.json) · [SHA-256](SHA256SUMS.txt)

Mỗi mục bên dưới có bộ ảnh theo trình tự và liên kết đến dữ liệu từng bước. Hai host Angular 22.3.4 trên Windows có thêm 7 ảnh bộ lọc mobile mỗi host. Kiểm tra trên Angular 22.1.6 chỉ chạy phần Angular. Tệp JSON lưu kết quả đọc từ DOM, request mô phỏng hoặc truy vết HTTP và PostgreSQL. Mở ảnh để xem kích thước gốc.

| Host | Ảnh | Đối chiếu |
|---|---|---|
| Angular 22.1.6, có initializer | [138 ảnh](coreonly-pr.md) | [Bundle](coreonly-pr/bundle.json) · [URL và số lần ghi](coreonly-pr/ui.json) |
| Mặc định | [192 ảnh](default.md) | [Bundle](default/bundle.json) · [URL và số lần ghi](default/ui.json) |
| Có initializer | [192 ảnh](initializer.md) | [Bundle](initializer/bundle.json) · [URL và số lần ghi](initializer/ui.json) |
| Có initializer trên Ubuntu CI | [192 ảnh CI](ci-initializer.md) | [Đối chiếu CI và local](ci/initializer/comparison.json) |

## Bộ lọc cột mobile

Chạy riêng tại máy local trên Pixel 7 mô phỏng. Dấu ↗ mở DOM và các tham số truy vấn. Chạy sau build AOT, dùng cùng fixture Product với E2E và máy chủ của repo trên hai cổng loopback riêng. Bản sao script và cấu hình có đuôi .txt.

| Host | Bảy bước theo thứ tự | Kiểm chứng |
|---|---|---|
| Mặc định | [Nút lọc](default/mobile/trigger.png) [↗](default/mobile/trigger.json) · [Các cột](default/mobile/open.png) [↗](default/mobile/open.json) · [Nhập mã](default/mobile/edit.png) [↗](default/mobile/edit.json) · [Chờ áp dụng](default/mobile/pending.png) [↗](default/mobile/pending.json) · [Lọc mã](default/mobile/column.png) [↗](default/mobile/column.json) · [Lọc và tìm](default/mobile/combined.png) [↗](default/mobile/combined.json) · [Xóa cả hai](default/mobile/cleared.png) [↗](default/mobile/cleared.json) | [Kết quả](default/mobile/summary.json) · [Test](default/mobile/mobile-default.spec.ts.txt) · [Cấu hình](default/mobile/mobile-default.config.cjs.txt) |
| Có initializer | [Nút lọc](initializer/mobile/trigger.png) [↗](initializer/mobile/trigger.json) · [Các cột](initializer/mobile/open.png) [↗](initializer/mobile/open.json) · [Nhập mã](initializer/mobile/edit.png) [↗](initializer/mobile/edit.json) · [Chờ áp dụng](initializer/mobile/pending.png) [↗](initializer/mobile/pending.json) · [Lọc mã](initializer/mobile/column.png) [↗](initializer/mobile/column.json) · [Lọc và tìm](initializer/mobile/combined.png) [↗](initializer/mobile/combined.json) · [Xóa cả hai](initializer/mobile/cleared.png) [↗](initializer/mobile/cleared.json) | [Kết quả](initializer/mobile/summary.json) · [Test](initializer/mobile/mobile-initializer.spec.ts.txt) · [Cấu hình](initializer/mobile/mobile-initializer.config.cjs.txt) |

Trong lượt thăm dò đầu trên host initializer, script tìm “Xong” theo gói dry-run. Bản 22.3.15 đã đổi tên nút thành “Áp dụng”. Xem [ảnh](probe/old-caption.png) và [DOM](probe/old-caption.json). Sau khi “Quay lại” từ phần nhập mã, giá trị vẫn hiện trong danh sách bộ lọc. Mở lại và chọn “Áp dụng” trong “Mã sản phẩm” lọc ngay và đóng hộp thoại. Để xóa, chọn “Xóa tất cả” rồi chọn “Áp dụng” trong “Bộ lọc”.
