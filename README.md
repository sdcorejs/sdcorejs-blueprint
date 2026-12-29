# Blueprint · Vị trí nút hành động chính

[Issue #34](https://github.com/sdcorejs/sdcorejs-blueprint/issues/34) · [PR #35](https://github.com/sdcorejs/sdcorejs-blueprint/pull/35) · [Trước sửa](https://github.com/sdcorejs/sdcorejs-blueprint/commit/4e3bb2be17f3604af1bd564f77c2dbaf78684f00) · [Sửa giao diện và test](https://github.com/sdcorejs/sdcorejs-blueprint/commit/1eda92bb948d33b9c3bf370ebb7b93610407386d) · [Bản kiểm chứng](https://github.com/sdcorejs/sdcorejs-blueprint/commit/f465facf4d4453f5eb6a90487c89da72cd3197be)

Có **592 ảnh**. Xem [324 ảnh trước và sau](gallery.md), [228 ảnh theo trạng thái](states.md) và [40 ảnh trên site](site.md). Mỗi mục có liên kết tới số đo JSON. Ảnh chụp ở hai kích thước desktop 1280×720, 1440×900 và bốn kích thước mobile 320×640, 360×800, 390×844, 412×839. Riêng site dùng 1280×720 và 412×839.

## Kết quả rà soát

| Màn hình | Trước | Sau | Kết quả |
|---|---|---|---|
| Sales Angular 1280 | [Ảnh](before/1280x720/angular/approval.png) | [Ảnh](after/1280x720/angular/approval.png) | Trả lại đơn đứng trước Duyệt đơn |
| Sales Next.js 390 | [Ảnh](before/390x844/next/approval.png) | [Ảnh](after/390x844/next/approval.png) | Duyệt đơn nằm cuối hàng |
| Product SPA 390 | [Ảnh](before/390x844/spa/create-dirty.png) | [Ảnh](after/390x844/spa/create-dirty.png) | Lưu đứng sau Bỏ bản nháp |
| Product Next.js 1280 | [Ảnh](before/1280x720/next/detail.png) | [Ảnh](after/1280x720/next/detail.png) | Cập nhật đứng sau Yêu thích |
| Mẫu chi tiết Angular 320 | [Ảnh](before/320x640/fragments/detail.png) | [Ảnh](after/320x640/fragments/detail.png) | Mép phải của Cập nhật từ 120,6 px sang 304 px |
| Mẫu drawer Angular 320 | [Ảnh](before/320x640/fragments/drawer.png) | [Ảnh](after/320x640/fragments/drawer.png) | Mép phải của Cập nhật đơn hàng từ 381,6 px về 296 px |
| Product Angular 320 | [Ảnh](before/320x640/angular/list.png) | [Ảnh](after/320x640/angular/list.png) | Danh sách, chi tiết, tạo và sửa đã đúng, giữ nguyên |
| Ảnh Signals 412 | [Ảnh](site/412x839/signals-before.png) | [Ảnh](site/412x839/signals-after.png) | Dán nhãn “Ảnh cũ” và nêu thứ tự cần dùng |

### Checklist

- [x] **AC1** Sales ở cả hai host. Căn phải nhóm nút cuối từng bước. Giữ quyền và xử lý chờ phản hồi. Xem [nhập đơn](after/390x844/angular/draft.png), [xác nhận](after/390x844/next/review.png), [đang trả đơn](states/390x844/angular/busy.png), [đã trả](states/390x844/next/returned.png) và [đã duyệt](after/390x844/next/approved.png).
- [x] **AC2** Product SPA và Next.js. Kiểm tra liên kết tạo, sửa, form ban đầu và khi chỉnh sửa, [chỉ đọc](states/320x640/next/read-detail.png), [đang lưu](states/320x640/spa/update-pending.png) và [xung đột hai tab](states/320x640/next/conflict.png). Mẫu Angular giữ nút chính bên phải khi xuống dòng.
- [x] **AC3** Kiểm tra thứ tự Tab, Enter, vị trí, tràn ngang và che khuất. [Số đo](measurements.json) bao gồm 162 cặp trước/sau và 228 trạng thái bổ sung. 318 trường hợp sau sửa có nút hoặc liên kết chính đều nằm trong chiều rộng màn hình, đứng cuối nhóm và cách mép phải vùng chứa dưới 1 px. 72 trường hợp kiểm tra focus, 12 chờ trả đơn, 24 chờ lưu và 12 xung đột đều đạt. Các ảnh còn lại ghi nhận trạng thái không có thao tác chính như chỉ đọc hoặc đã hoàn thành.
- [x] **AC4** Đồng bộ 9 trang liên quan. Đánh dấu ảnh Signals từ portal-template theo quy tắc của repo. Mở PR riêng để review. Giữ nguyên dependency, workflow, Core 22.3.15 và cách chọn stable.

## Tái hiện và kiểm tra cục bộ

Các kiểm tra mới chạy trên giao diện cũ đã phát hiện sai vị trí ngay ở bước Kiểm tra đơn trên [hai chiều Sales](logs/red-test-nestjs-consumer.txt) và liên kết Tạo sản phẩm ở [SPA](logs/red-test-react-spa.txt) và [Next.js](logs/red-test-nextjs-consumer.txt). [Hai mẫu hẹp](logs/red-examples.txt) thất bại trước sửa, hai mẫu rộng đạt. [Hai ca Signals](logs/red-signals.txt) thất bại trước khi thêm nhãn. Những lỗi ở các bước sau có thể xem độc lập qua ảnh và số đo trước sửa. Việc chụp thành công chỉ ghi nhận trạng thái của trang.

| Bộ kiểm tra | Kết quả sau sửa |
|---|---|
| Angular | [Foundation](logs/foundation-final.txt), [29 ca ma trận](logs/matrix.txt), [25 ca hợp đồng và bundle](logs/consumer-contract.txt), [20 test trình duyệt, AOT và 105 E2E](logs/angular.txt) |
| React | [11 test nền tảng](logs/react-foundation.txt), [7 E2E SPA](logs/spa.txt), [4 API và 39 E2E Next.js](logs/next.txt) |
| NestJS | [42 test](logs/nest.txt), [24 E2E tích hợp Angular và Next.js với PostgreSQL](logs/integration.txt) |
| Site | [53 trang, 46 Markdown, 109 ví dụ](logs/site-final-sync.txt), [build](logs/site-final-build.txt), [25 test và 156 E2E đạt, 10 ca bỏ qua trên mobile theo cấu hình](logs/site-final.txt). [Hai ca Signals](logs/site-signals.txt) đều đạt và đã tính trong 156 ca |
| Ảnh | [Trước](logs/capture-before.txt), [sau](logs/capture-after.txt), [trạng thái](logs/capture-states.txt), [lưu và xung đột](logs/capture-product.txt) |

[Thông tin bản dựng và SHA-256](build.json) · [Lệnh và kết quả cục bộ](local.json) · [SHA-256 từng tệp](SHA256SUMS.txt)

## Phạm vi và môi trường

- Ngày 29/12/2026, Windows x64, Node 24.19.0, Angular 22.1.6, Core 22.3.15, Playwright 1.63.0, Chromium 153.0.8010.12. Dùng cấu hình Desktop Chrome và mô phỏng Pixel 7 với các viewport nêu trên. Ảnh toàn trang có thể cao hơn viewport.
- So sánh bản có cùng cây nguồn với main tại `4e3bb2b` và mã giao diện tại `1eda92b`. Commit tiếp theo `f465fac` cập nhật tài liệu, nhãn Signals và test site. Đã chạy lại site và Angular foundation sau thay đổi đó.
- Ảnh ứng dụng dùng dữ liệu mẫu, phiên giả lập, HTTP cục bộ và SQLite. Để chụp trạng thái chờ, Playwright tạm giữ yêu cầu ghi. Xung đột được tạo bằng hai tab sửa cùng sản phẩm. Kiểm tra tích hợp chạy riêng với NestJS và PostgreSQL tạm.
- Các mẫu minh họa trong `angular/ui-patterns.md` được biên dịch trong host thử với Core và quyền giả lập để hiện đủ nút. Chỉ kiểm tra bố cục các mẫu, không triển khai nghiệp vụ trong ví dụ.
- Xét nhóm hành động chính cấp trang và từng bước nghiệp vụ. Điều hướng, tìm kiếm, sắp xếp, phân trang, quản lý dòng, tồn kho và điều khiển của vùng riêng có chức năng độc lập. Các số đo chỉ liệt kê các phần tử được theo dõi. Ảnh Signals gốc thuộc portal-template, mã nguồn giao diện đó nằm ngoài Blueprint.
- Chưa thử trên thiết bị thật, trình đọc màn hình, hệ thống đăng nhập hay dịch vụ sản xuất. Kết quả cục bộ và trích đoạn log đã lọc chỉ phục vụ kiểm chứng trong phạm vi trên.

## GitHub Actions

Cả 9 job của PR #35 đều đạt trên `f465facf4d4453f5eb6a90487c89da72cd3197be`. Baseline Angular 22.1.6 và stable Angular 22.3.4 cùng dùng Core 22.3.15. Mỗi bộ đều đạt 20 test Angular, 105 E2E Angular và 24 E2E tích hợp. Các lần chạy này xác nhận lại cùng bộ test trên CI.

| Workflow | Job và trích đoạn log |
|---|---|
| [React and Next.js Blueprint validation](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52449427195) | [react-foundation](ci/head/react-foundation.txt) · [nextjs-consumer](ci/head/nextjs-consumer.txt) · [react-spa](ci/head/react-spa.txt) |
| [NestJS architecture, Product and Sales integration](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52449427221) | [image](ci/head/image.txt) · [sales](ci/head/sales.txt) |
| [Angular Blueprint validation](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52449427173) | [stable](ci/head/stable.txt) · [consumer](ci/head/consumer.txt) · [foundation](ci/head/foundation.txt) · [site](ci/head/site.txt) |

[Trạng thái từng bước và liên kết job](ci/head/results.json) · [Thông tin artifact GitHub Actions](ci/archives.json)

Các artifact của Actions có hạn lưu. Ảnh, số đo và log đã lọc nằm trong nhánh bằng chứng riêng để tra cứu sau khi artifact hết hạn.
