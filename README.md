# Product trên Core 22.3.15 sau khi merge [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) và [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33)

Đã merge [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) vào main tại [1f55c79](https://github.com/sdcorejs/sdcorejs-blueprint/commit/1f55c79163546740b623a533e6058eb37a64159c). Nhánh Product nhận main tại [92b5953](https://github.com/sdcorejs/sdcorejs-blueprint/commit/92b5953a573811fcdfb6150dc59f868edc55eb73). Cả 9 job của [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) hoàn tất lúc 08:42:04 ngày 29/12/2026 (UTC+7). GitHub ghi nhận merge tại [4e3bb2b](https://github.com/sdcorejs/sdcorejs-blueprint/commit/4e3bb2be17f3604af1bd564f77c2dbaf78684f00) lúc 08:42:43. Cả 11 job kiểm tra lại main đều đạt, bao gồm triển khai Pages.

[Header và site](gallery.md) · [Danh sách, rời trang và tích hợp](product.md) · [Mốc CI và merge](ci/timing.json) · [SHA-256](SHA256SUMS.txt)

## Tiêu chí nghiệm thu

### [#30](https://github.com/sdcorejs/sdcorejs-blueprint/issues/30) · Cập nhật baseline

- [x] **AC1** Core 22.3.15 từ npm, Angular 22.1.6. Đối chiếu integrity của tarball và sáu module đã cài. Kiểm tra cài sạch, dependency tree và build production. [Nguồn, SHA-256 và bundle](build.json) · [Thay đổi lock](https://github.com/sdcorejs/sdcorejs-blueprint/blob/8156c82a624ed24812472afd3e77e7315bf56e77/lock.json).
- [x] **AC2** Đã gỡ workflow và script thử 22.3.16. Bộ chọn stable giữ nguyên, chọn Angular 22.3.4 và Core 22.3.15 trong [bản sao CI](ci/stable-selection.json).
- [x] **AC3** Bảng, bộ lọc, tìm kiếm, phân trang, focus và hộp thoại đều được kiểm tra trên desktop và mobile. [Ảnh và dữ liệu](product.md) · [Bốn trang tài liệu](gallery.md) · [Đồng bộ 53 trang](logs/site-sync.txt).
- [x] **AC4** [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) tách riêng sau [#29](https://github.com/sdcorejs/sdcorejs-blueprint/pull/29), đạt 9/9 trên PR và 11/11 trên [main sau merge](ci/merged31/results.json). [Báo cáo gốc của #31](https://github.com/sdcorejs/sdcorejs-blueprint/blob/8156c82a624ed24812472afd3e77e7315bf56e77/README.md).

### [#32](https://github.com/sdcorejs/sdcorejs-blueprint/issues/32) · Thứ tự hành động trong header Product

- [x] **AC1** “Tài liệu module” đứng trước “Tạo mới”. Nút tạo cách mép phải 16 px, hai liên kết cách nhau 8 px. Không chồng lấn hoặc tràn ngang ở cả sáu chiều rộng 320, 360, 390, 412, 1280 và 1440 px. [Tọa độ](layout.json) · [Desktop](header/1280x720/alpha/actions.png) · [Mobile](header/412x839/alpha/actions.png).
- [x] **AC2** Đúng đường dẫn cho Alpha và Beta, tài liệu trả HTTP 200. [Tab](header/412x839/beta/focus.json) đến “Tạo mới”, [Enter mở form](header/412x839/beta/create.png). [Chỉ xem](header/390x844/alpha/list-only.png) vẫn đọc được tài liệu và ẩn hành động tạo.
- [x] **AC3** [Trước khi sửa](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6c989808b892b307fbede91eb3cd0aaacc25c8a8/logs/red.txt) có bốn ca sai vị trí và hai ca chỉ xem đạt. Sau khi nhận main, [baseline](ci/head/consumer.txt) và [stable](ci/head/stable.txt) đều qua sáu ca mới trong tổng số 105 E2E. [24 ca đo bổ sung](logs/header.txt) đạt. [Đối chứng trước và sau ban đầu](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6c989808b892b307fbede91eb3cd0aaacc25c8a8/README.md).
- [x] **AC4** [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) giữ nguyên bản sửa khi nhận main. So với [1f55c79](https://github.com/sdcorejs/sdcorejs-blueprint/commit/1f55c79163546740b623a533e6058eb37a64159c), chỉ đổi template, test responsive và HANDOFF.md. Không thay dependency, workflow, stable hay cấu hình quyền. [Hai parent và Git tree](ci/checkout.json) · [Commit đã merge](ci/main.json).

Yêu cầu ban đầu là để hai PR mở chờ review. Lần bàn giao này thực hiện chỉ dẫn tiếp theo, merge theo thứ tự sau khi kiểm tra CI. Hai bộ bằng chứng ban đầu vẫn giữ nguyên.

## Kết quả GitHub Actions

| Mốc | Commit | Job đạt | Angular | React | Backend | Triển khai |
|---|---|---|---|---|---|---|
| [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) | [9e3da51](https://github.com/sdcorejs/sdcorejs-blueprint/commit/9e3da517797a3155238f1d43d1b5f60afca5a345) | 9/9 | [Angular và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029081) | [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029189) | [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029091) | — |
| main sau [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) | [1f55c79](https://github.com/sdcorejs/sdcorejs-blueprint/commit/1f55c79163546740b623a533e6058eb37a64159c) | 11/11 | [Angular và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425681448) | [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425681581) | [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425681709) | [Pages](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425681458) |
| [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) đã cập nhật | [92b5953](https://github.com/sdcorejs/sdcorejs-blueprint/commit/92b5953a573811fcdfb6150dc59f868edc55eb73) | 9/9 | [Angular và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425784284) | [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425784358) | [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52425784279) | — |
| main sau [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) | [4e3bb2b](https://github.com/sdcorejs/sdcorejs-blueprint/commit/4e3bb2be17f3604af1bd564f77c2dbaf78684f00) | 11/11 | [Angular và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52427258703) | [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52427258748) | [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52427258742) | [Pages](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52427258712) |

Tổng số ca dưới đây tính cho mỗi lượt trên phiên bản có bản sửa header. Trước đó, [#31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) có 99 E2E Angular. Sáu ca header của [#33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) nâng tổng lên 105. Chi tiết theo bước có ở [main sau #31](ci/merged31/results.json), [PR #33](ci/head/results.json) và [main sau #33](ci/merged33/results.json).

| Phạm vi | Kết quả |
|---|---|
| [Baseline](ci/head/consumer.txt) và [stable](ci/head/stable.txt) | Mỗi cấu hình có 16 test Angular, build AOT, kiểm tra bundle và 105 E2E đạt. Bộ chọn stable qua 29 test. [Angular foundation](ci/head/foundation.txt) đạt. |
| [NestJS và PostgreSQL](ci/head/sales.txt) | Mỗi cấu hình đạt 42 test và 24 E2E tích hợp Product, Sales. Job image đạt trên CI. |
| [React](ci/head/react-foundation.txt), [SPA](ci/head/react-spa.txt), [Next.js](ci/head/nextjs-consumer.txt) | 11 test, 6 E2E SPA, 4 test API Next.js và 38 E2E Next.js đạt. |
| [Site](ci/head/site.txt) | 25 test và 154 E2E đạt. Có 10 ca bỏ qua mỗi lượt trên project mobile theo điều kiện viewport và bàn phím của suite. [Danh sách ca](logs/site.txt) · [Điều kiện bỏ qua](https://github.com/sdcorejs/sdcorejs-blueprint/blob/4e3bb2be17f3604af1bd564f77c2dbaf78684f00/site/e2e/site.spec.mjs#L153). |

## Kiểm tra dữ liệu và phạm vi

- [Bản dựng Windows](build.json) dùng Node 24.19.0, npm 11.20.0, Playwright 1.63.0 và Chromium 153.0.8010.12. [Kết quả local](local.json) gồm baseline cài sạch, matrix, hai foundation, React SPA, Next.js, NestJS, tích hợp và site. [Bundle qua gateway](logs/integration.txt) khớp SHA-256 với CI baseline. Stable và image chạy trên GitHub Actions Ubuntu 26.04.1. [Môi trường CI](ci/head/consumer.txt).
- Đối chiếu SHA-256 của ba gói kết quả [trên PR](ci/archives.json) và ba gói [trên main](ci/merged33/archives.json). [Baseline](ci/baseline/index.json) và [stable](ci/stable/index.json) của PR có cùng kết quả trên [các trường đã so sánh](comparison.json) của 112 trạng thái điều hướng, 22 trạng thái bảng và 12 ca tích hợp mỗi cấu hình. Mỗi cấu hình có 20 luồng rời trang và 40 lần kiểm tra focus trong hộp thoại.
- [Đối chiếu PR với main](ci/merged33/comparison.json) cho 292 bản ghi trên hai cấu hình. Các trường đã so sánh đều trùng khớp. Có 12/12 ảnh header trùng SHA-256. [Ảnh từ PR](ci/header-images.json) · [Ảnh từ main](ci/merged33/header-images.json).
- Product dùng HTTP fixture với quyền giả lập và tài liệu tĩnh từ bản build. Luồng tích hợp dùng hai frontend, NestJS và PostgreSQL tạm với phiên kiểm thử. Ảnh mobile dùng Chromium giả lập Pixel 7 và các viewport bổ sung. Chưa kiểm trên điện thoại thật, trình đọc màn hình, IdP hay dịch vụ sản xuất. Chỉ lưu trích đoạn log đã lọc, ảnh và dữ liệu kiểm thử.
