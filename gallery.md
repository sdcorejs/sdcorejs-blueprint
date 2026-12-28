# Ảnh và dữ liệu kiểm chứng Blueprint #30 với npm 22.3.15

[Báo cáo](README.md) · [CI](ci/results.json) · [SHA-256](SHA256SUMS.txt)

Mỗi mục bên dưới có bộ ảnh theo trình tự và liên kết đến dữ liệu từng bước. Mỗi bộ có 192 ảnh tại máy local, 192 ảnh từ GitHub Actions và 7 ảnh bổ sung về bộ lọc trên mobile. Bốn trang hướng dẫn có thêm 32 ảnh. Tệp JSON lưu kết quả đọc từ DOM, request mô phỏng hoặc truy vết HTTP và PostgreSQL. Mở ảnh để xem kích thước gốc.

| Bộ Angular | Ảnh | Đối chiếu |
|---|---|---|
| Baseline 22.1.6 | [192 ảnh](baseline.md) | [Bundle](baseline/bundle.json) · [URL và số lần ghi](baseline/ui.json) |
| Baseline 22.1.6 · Ubuntu CI | [192 ảnh](ci-baseline.md) | [Đối chiếu CI và local](ci/baseline/comparison.json) |
| Stable 22.3.4 | [192 ảnh](stable.md) | [Bundle](stable/bundle.json) · [URL và số lần ghi](stable/ui.json) |
| Stable 22.3.4 · Ubuntu CI | [192 ảnh](ci-stable.md) | [Đối chiếu CI và local](ci/stable/comparison.json) |

## Bộ lọc cột mobile

Chạy riêng tại máy local trên Pixel 7 mô phỏng. Dấu ↗ mở DOM và các tham số truy vấn. Chạy sau build AOT, dùng cùng fixture Product với E2E và máy chủ của repo trên hai cổng loopback riêng. Bản sao script và cấu hình có đuôi .txt.

| Bộ Angular | Bảy bước theo thứ tự | Kiểm chứng |
|---|---|---|
| Baseline 22.1.6 | [Nút lọc](baseline/mobile/trigger.png) [↗](baseline/mobile/trigger.json) · [Các cột](baseline/mobile/open.png) [↗](baseline/mobile/open.json) · [Nhập mã](baseline/mobile/edit.png) [↗](baseline/mobile/edit.json) · [Chờ áp dụng](baseline/mobile/pending.png) [↗](baseline/mobile/pending.json) · [Lọc mã](baseline/mobile/column.png) [↗](baseline/mobile/column.json) · [Lọc và tìm](baseline/mobile/combined.png) [↗](baseline/mobile/combined.json) · [Xóa cả hai](baseline/mobile/cleared.png) [↗](baseline/mobile/cleared.json) | [Kết quả](baseline/mobile/summary.json) · [Test](baseline/mobile/mobile-baseline.spec.ts.txt) · [Cấu hình](baseline/mobile/mobile-baseline.config.cjs.txt) |
| Stable 22.3.4 | [Nút lọc](stable/mobile/trigger.png) [↗](stable/mobile/trigger.json) · [Các cột](stable/mobile/open.png) [↗](stable/mobile/open.json) · [Nhập mã](stable/mobile/edit.png) [↗](stable/mobile/edit.json) · [Chờ áp dụng](stable/mobile/pending.png) [↗](stable/mobile/pending.json) · [Lọc mã](stable/mobile/column.png) [↗](stable/mobile/column.json) · [Lọc và tìm](stable/mobile/combined.png) [↗](stable/mobile/combined.json) · [Xóa cả hai](stable/mobile/cleared.png) [↗](stable/mobile/cleared.json) | [Kết quả](stable/mobile/summary.json) · [Test](stable/mobile/mobile-stable.spec.ts.txt) · [Cấu hình](stable/mobile/mobile-stable.config.cjs.txt) |

## Tài liệu trên site

Từng hàng gồm toàn trang, phần hướng dẫn trên màn hình và nội dung hiển thị. Đã kiểm phiên bản Core, ghi chú từng trang và độ rộng tài liệu. Ảnh toàn trang có thể chứa vùng cuộn riêng của ví dụ mã.

| Màn hình | Trang | Hướng dẫn | Toàn trang | Nội dung |
|---|---|---|---|---|
| 1440x900 | Danh sách | [Bước 4](site/1440x900/bp-list-guidance.png) | [Toàn trang](site/1440x900/bp-list-page.png) | [DOM](site/1440x900/bp-list.json) |
| 1440x900 | Dịch vụ | [Bước 3](site/1440x900/bp-services-guidance.png) | [Toàn trang](site/1440x900/bp-services-page.png) | [DOM](site/1440x900/bp-services.json) |
| 1440x900 | Tạo và sửa | [Bước 4](site/1440x900/bp-create-update-guidance.png) | [Toàn trang](site/1440x900/bp-create-update-page.png) | [DOM](site/1440x900/bp-create-update.json) |
| 1440x900 | Kiểm thử | [Bước 5](site/1440x900/bp-testing-guidance.png) | [Toàn trang](site/1440x900/bp-testing-page.png) | [DOM](site/1440x900/bp-testing.json) |
| 1280x720 | Danh sách | [Bước 4](site/1280x720/bp-list-guidance.png) | [Toàn trang](site/1280x720/bp-list-page.png) | [DOM](site/1280x720/bp-list.json) |
| 1280x720 | Dịch vụ | [Bước 3](site/1280x720/bp-services-guidance.png) | [Toàn trang](site/1280x720/bp-services-page.png) | [DOM](site/1280x720/bp-services.json) |
| 1280x720 | Tạo và sửa | [Bước 4](site/1280x720/bp-create-update-guidance.png) | [Toàn trang](site/1280x720/bp-create-update-page.png) | [DOM](site/1280x720/bp-create-update.json) |
| 1280x720 | Kiểm thử | [Bước 5](site/1280x720/bp-testing-guidance.png) | [Toàn trang](site/1280x720/bp-testing-page.png) | [DOM](site/1280x720/bp-testing.json) |
| 390x844 | Danh sách | [Bước 4](site/390x844/bp-list-guidance.png) | [Toàn trang](site/390x844/bp-list-page.png) | [DOM](site/390x844/bp-list.json) |
| 390x844 | Dịch vụ | [Bước 3](site/390x844/bp-services-guidance.png) | [Toàn trang](site/390x844/bp-services-page.png) | [DOM](site/390x844/bp-services.json) |
| 390x844 | Tạo và sửa | [Bước 4](site/390x844/bp-create-update-guidance.png) | [Toàn trang](site/390x844/bp-create-update-page.png) | [DOM](site/390x844/bp-create-update.json) |
| 390x844 | Kiểm thử | [Bước 5](site/390x844/bp-testing-guidance.png) | [Toàn trang](site/390x844/bp-testing-page.png) | [DOM](site/390x844/bp-testing.json) |
| 412x839 | Danh sách | [Bước 4](site/412x839/bp-list-guidance.png) | [Toàn trang](site/412x839/bp-list-page.png) | [DOM](site/412x839/bp-list.json) |
| 412x839 | Dịch vụ | [Bước 3](site/412x839/bp-services-guidance.png) | [Toàn trang](site/412x839/bp-services-page.png) | [DOM](site/412x839/bp-services.json) |
| 412x839 | Tạo và sửa | [Bước 4](site/412x839/bp-create-update-guidance.png) | [Toàn trang](site/412x839/bp-create-update-page.png) | [DOM](site/412x839/bp-create-update.json) |
| 412x839 | Kiểm thử | [Bước 5](site/412x839/bp-testing-guidance.png) | [Toàn trang](site/412x839/bp-testing-page.png) | [DOM](site/412x839/bp-testing.json) |
