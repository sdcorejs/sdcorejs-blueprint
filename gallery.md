# Ảnh và dữ liệu kiểm chứng Blueprint #28

[Báo cáo](README.md) · [CI](ci/results.json) · [SHA-256](SHA256SUMS.txt)

Mỗi mục bên dưới có bộ ảnh theo trình tự và liên kết đến dữ liệu từng bước. Tệp JSON lưu kết quả đọc từ DOM, request mô phỏng hoặc truy vết HTTP và PostgreSQL. Mở ảnh để xem kích thước gốc.

| Host | Windows local | Ubuntu CI | Đối chiếu |
|---|---|---|---|
| Mặc định | [192 ảnh](default.md) | [192 ảnh](ci-default.md) | [Trường đã so và chênh lệch](ci/default/comparison.json) |
| Có initializer | [192 ảnh](initializer.md) | [192 ảnh](ci-initializer.md) | [Trường đã so và chênh lệch](ci/initializer/comparison.json) |

## Bộ lọc cột mobile

Chạy riêng tại máy local trên Pixel 7 mô phỏng. Dấu ↗ mở DOM và các tham số truy vấn. Chạy sau build AOT, dùng cùng fixture Product với E2E và máy chủ của repo trên hai cổng loopback riêng. Bản sao script và cấu hình có đuôi .txt.

| Host | Bảy bước theo thứ tự | Kiểm chứng |
|---|---|---|
| Mặc định | [Nút lọc](default/mobile/trigger.png) [↗](default/mobile/trigger.json) · [Các cột](default/mobile/open.png) [↗](default/mobile/open.json) · [Nhập mã](default/mobile/edit.png) [↗](default/mobile/edit.json) · [Chờ áp dụng](default/mobile/pending.png) [↗](default/mobile/pending.json) · [Lọc mã](default/mobile/column.png) [↗](default/mobile/column.json) · [Lọc và tìm](default/mobile/combined.png) [↗](default/mobile/combined.json) · [Xóa cả hai](default/mobile/cleared.png) [↗](default/mobile/cleared.json) | [Kết quả](default/mobile/summary.json) · [Test](default/mobile/mobile-default.spec.ts.txt) · [Cấu hình](default/mobile/mobile-default.config.cjs.txt) |
| Có initializer | [Nút lọc](initializer/mobile/trigger.png) [↗](initializer/mobile/trigger.json) · [Các cột](initializer/mobile/open.png) [↗](initializer/mobile/open.json) · [Nhập mã](initializer/mobile/edit.png) [↗](initializer/mobile/edit.json) · [Chờ áp dụng](initializer/mobile/pending.png) [↗](initializer/mobile/pending.json) · [Lọc mã](initializer/mobile/column.png) [↗](initializer/mobile/column.json) · [Lọc và tìm](initializer/mobile/combined.png) [↗](initializer/mobile/combined.json) · [Xóa cả hai](initializer/mobile/cleared.png) [↗](initializer/mobile/cleared.json) | [Kết quả](initializer/mobile/summary.json) · [Test](initializer/mobile/mobile-initializer.spec.ts.txt) · [Cấu hình](initializer/mobile/mobile-initializer.config.cjs.txt) |

## Tài liệu và checklist

Kiểm tra hai trang sau đồng bộ. Ảnh toàn trang, hướng dẫn vừa chỉnh và tiêu chí được chọn có liên kết riêng.

| Trang | Viewport | Ảnh | Dữ liệu |
|---|---|---|---|
| bp-services | 1440×900 | [Toàn trang](site/1440x900/bp-services-page.png) · [Hướng dẫn](site/1440x900/bp-services-guidance.png) · [Checklist](site/1440x900/bp-services-acceptance.png) | [DOM và focus](site/1440x900/bp-services.json) |
| bp-services | 1280×720 | [Toàn trang](site/1280x720/bp-services-page.png) · [Hướng dẫn](site/1280x720/bp-services-guidance.png) · [Checklist](site/1280x720/bp-services-acceptance.png) | [DOM và focus](site/1280x720/bp-services.json) |
| bp-services | 412×839 | [Toàn trang](site/412x839/bp-services-page.png) · [Hướng dẫn](site/412x839/bp-services-guidance.png) · [Checklist](site/412x839/bp-services-acceptance.png) | [DOM và focus](site/412x839/bp-services.json) |
| bp-services | 390×844 | [Toàn trang](site/390x844/bp-services-page.png) · [Hướng dẫn](site/390x844/bp-services-guidance.png) · [Checklist](site/390x844/bp-services-acceptance.png) | [DOM và focus](site/390x844/bp-services.json) |
| bp-testing | 1440×900 | [Toàn trang](site/1440x900/bp-testing-page.png) · [Hướng dẫn](site/1440x900/bp-testing-guidance.png) · [Checklist](site/1440x900/bp-testing-acceptance.png) | [DOM và focus](site/1440x900/bp-testing.json) |
| bp-testing | 1280×720 | [Toàn trang](site/1280x720/bp-testing-page.png) · [Hướng dẫn](site/1280x720/bp-testing-guidance.png) · [Checklist](site/1280x720/bp-testing-acceptance.png) | [DOM và focus](site/1280x720/bp-testing.json) |
| bp-testing | 412×839 | [Toàn trang](site/412x839/bp-testing-page.png) · [Hướng dẫn](site/412x839/bp-testing-guidance.png) · [Checklist](site/412x839/bp-testing-acceptance.png) | [DOM và focus](site/412x839/bp-testing.json) |
| bp-testing | 390×844 | [Toàn trang](site/390x844/bp-testing-page.png) · [Hướng dẫn](site/390x844/bp-testing-guidance.png) · [Checklist](site/390x844/bp-testing-acceptance.png) | [DOM và focus](site/390x844/bp-testing.json) |
