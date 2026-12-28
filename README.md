# Product · “Tạo mới” ở ngoài cùng bên phải

[Blueprint #32](https://github.com/sdcorejs/sdcorejs-blueprint/issues/32) · [PR #33](https://github.com/sdcorejs/sdcorejs-blueprint/pull/33) · [Commit 3ba3c3b](https://github.com/sdcorejs/sdcorejs-blueprint/commit/3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b) · [Thư viện ảnh](gallery.md) · [Kết quả CI](ci/results.json) · [SHA-256](SHA256SUMS.txt)

Ngày 29/12/2026 tại Việt Nam. Trên danh sách Product, “Tài liệu module” đứng trước “Tạo mới” cả trong DOM lẫn thứ tự Tab. [Template](https://github.com/sdcorejs/sdcorejs-blueprint/blob/3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b/validation/angular-consumer/src/modules/mdm/features/product/pages/list/list.component.html#L1-L5) dùng `justify-content-end` của Core để giữ vị trí khi nhóm hành động xuống dòng. [Quy ước Blueprint](https://github.com/sdcorejs/sdcorejs-blueprint/blob/3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b/angular/ui-patterns.md#header-có-nhiều-action-và-menu) và hướng dẫn trên site giữ nguyên.

## Trước và sau trên baseline

| Màn hình | Trước · 5c60827 | Sau · 3ba3c3b |
|---|---|---|
| Desktop 1280 × 720 | [![Trước trên desktop](before/1280x720/alpha/actions.png)](before/1280x720/alpha/actions.png) | [![Sau trên desktop](after/1280x720/alpha/actions.png)](after/1280x720/alpha/actions.png) |
| Pixel 7 mô phỏng 412 × 839 | [![Trước trên mobile](before/412x839/alpha/actions.png)](before/412x839/alpha/actions.png) | [![Sau trên mobile](after/412x839/alpha/actions.png)](after/412x839/alpha/actions.png) |

**Vị trí đã đo.** Desktop 1280 px có mép phải nhóm ở x = 1264. Mép phải “Tạo mới” từ x = 1161,80 về 1264. Trên Pixel 7, giá trị từ 297,80 về 396. Cả sáu kích thước sau sửa đều giữ khoảng đệm 16 px so với mép phải của viewport. [Số đo và phiên bản](measurements.json).

Với [bộ khóa đề xuất ở PR #31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31), Core 22.3.15 đặt nhóm hành động dưới tiêu đề khi màn hình hẹp. [Ảnh 320 px](core315/320x640/beta/actions.png) và [ảnh 412 px](core315/412x839/alpha/actions.png) cho thấy hai liên kết cùng hàng và “Tạo mới” ở ngoài cùng bên phải.

## Checklist nghiệm thu

- [x] **AC1**. Căn phải và không chồng lấn. [So sánh desktop và mobile](gallery.md) cho cả Alpha và Beta. Kiểm nhóm hành động, vùng hiển thị và cuộn ngang.
- [x] **AC2**. [Tài liệu](after/412x839/alpha/documents.png) → [Tab tới Tạo mới](after/412x839/alpha/focus.png) → [Enter mở form](after/412x839/alpha/create.png). [Trạng thái focus](after/412x839/alpha/focus.json) và [route Beta](after/390x844/beta/create.json) xác nhận đích. Tài liệu trả HTTP 200 dưới mỗi đường dẫn module. [Quyền chỉ xem](after/412x839/alpha/list-only.png) vẫn thấy tài liệu và không có hành động tạo.
- [x] **AC3**. [Sáu test hồi quy](https://github.com/sdcorejs/sdcorejs-blueprint/blob/3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/responsive.e2e-spec.ts#L74-L113) chạy trên Chromium desktop và Pixel 7. [Trước sửa](logs/red.txt), bốn ca vị trí thất bại ở kiểm tra mép phải và hai ca chỉ xem đạt. [Sau sửa](logs/green.txt), cả sáu đạt. [Ảnh từ CI](gallery.md#ảnh-từ-github-actions) đi kèm nguồn artifact và checksum.
- [x] **AC4**. [Ba tệp thay đổi](https://github.com/sdcorejs/sdcorejs-blueprint/compare/5c6082727887a14bf2c7a6c968dbc5ac0918597c...3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b) gồm template, test và HANDOFF. PR riêng từ main tại 5c60827, chưa merge. Giữ nguyên các dependency, cấu hình stable và workflow. [Cây mã nguồn dùng cho CI](ci/checkout.json) trùng với commit của PR.

## Kết quả kiểm thử

| Bộ | Môi trường và kết quả | Dữ liệu |
|---|---|---|
| Local · baseline | Angular 22.1.6, Core 22.3.1. TypeScript, 16 test Angular, AOT production và 95 E2E đạt, bao gồm sáu ca mới. | [Log](logs/baseline.txt) · [Từng lệnh](runs.json) |
| Local · đối chiếu #31 | Bản sao riêng của [9e3da51](https://github.com/sdcorejs/sdcorejs-blueprint/commit/9e3da517797a3155238f1d43d1b5f60afca5a345) với chính template và test của #33. Angular 22.1.6, Core 22.3.15. Kiểm kiểu, build production và 6/6 E2E header đạt. Chỉ chạy nhóm header trong bản sao này. | [TypeScript](logs/core315-type.txt) · [Build](logs/core315-build.txt) · [E2E](logs/core315-e2e.txt) |
| Local · ma trận và site | 29/29 test, đồng bộ 53 trang. | [Ma trận](logs/matrix.txt) · [Site](logs/site-sync.txt) |
| [CI Angular](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52344147487) | Baseline đạt 16 test Angular và 95 E2E. [Stable](ci/stable-selection.json) chọn Angular 22.3.4 với Core 22.3.15, đạt 16 test Angular, 105 E2E và 24 ca tích hợp. Mỗi lượt site đạt 25 test và 154 E2E. | [Baseline](ci/consumer.txt) · [Stable](ci/stable.txt) · [Site](ci/site.txt) |
| [CI hai host thử](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52344147505) | Trên tarball thử 22.3.16, mỗi host đạt 16 test Angular, 105 E2E, 42 test NestJS và 24 E2E tích hợp. Workflow vẫn còn trên nhánh gốc của #33. | [Mặc định](ci/candidate-default.txt) · [Initializer](ci/candidate-initializer.txt) |
| [CI React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52344147409) | 11 test foundation, 6 E2E SPA, 4 test API và 38 E2E Next.js đạt. | [Foundation](ci/react-foundation.txt) · [SPA](ci/react-spa.txt) · [Next.js](ci/nextjs-consumer.txt) |
| [CI NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52344147538) | 42 test NestJS, 24 E2E tích hợp và kiểm tra image đạt. | [Tích hợp](ci/sales.txt) · [Image](ci/image.txt) |

**Cả 11 job trên Ubuntu đã đạt.** Sáu ca header đều đạt trên baseline, stable và từng host thử. Tại máy local, [42 test NestJS](logs/nest.txt) và [24 E2E tích hợp](logs/integration.txt) cũng đạt. SHA-256 của tệp JS và lock phục vụ qua gateway trùng với [CI baseline](ci/sales.txt). Xem kết quả từng bước trong [11 job của 4 workflow](ci/results.json). Các lượt site bỏ qua 10 trường hợp mobile theo [cấu hình của bộ test](https://github.com/sdcorejs/sdcorejs-blueprint/blob/3ba3c3b9c7837cf82c7d2eee35a102adcb8de96b/site/e2e/site.spec.mjs). Không cộng dồn các lượt chạy lặp.

## Cách kiểm chứng

Local Windows x64, Node 24.19.0, npm 11.20.0, Playwright 1.63.0 và Chromium 153.0.8010.12. Từ thư mục `validation/angular-consumer` của PR, có thể chạy lại bằng các lệnh sau.

```sh
npm ci --include=optional
npx playwright install chromium
npm run check
npm run test:e2e -- -g "Product header"
```

Để tái hiện lỗi, dùng bản sao của [5c60827](https://github.com/sdcorejs/sdcorejs-blueprint/commit/5c6082727887a14bf2c7a6c968dbc5ac0918597c) với duy nhất tệp test mới, giữ template gốc. Hai lượt build đầu trên Windows bị [lỗi cấp phát bộ nhớ](logs/before-build.txt) và [esbuild dừng](logs/before-one.txt). Lượt [build trước sửa](logs/before-limited.txt) đạt với một worker, giới hạn bộ nhớ và tắt biên dịch TypeScript song song. Giữ cấu hình AOT production và kiểm tra bundle. [Bản sau sửa](logs/after-build.txt) cũng đạt. Cấu hình máy không được đưa vào PR.

[Script chụp thêm](logs/capture.spec.ts.txt) dùng [cấu hình riêng](logs/capture.config.cjs.txt) và [hướng dẫn chạy server loopback](logs/preview.mjs.txt) để kiểm cả hai module, hai mức quyền và sáu viewport. Mỗi lượt 24 ca. [Trước sửa](logs/before-screens.txt) chỉ ghi nhận thứ tự cũ. [Sau sửa](logs/after-screens.txt) và [trên bộ khóa #31](logs/core315-screens.txt) kiểm cả bàn phím và form tạo mới. Các ảnh cục bộ có JSON riêng, theo CSS pixel. [Ảnh CI](ci/header-images.json) trích từ hai ZIP đã kiểm SHA-256 theo [danh sách artifact](ci/archives.json). Tổng cộng 144 ảnh local và 12 ảnh CI.

Product dùng HTTP fixture cho danh sách và quyền. Tài liệu lấy từ tài nguyên của bản build. Bộ liên ứng dụng dùng NestJS và PostgreSQL nhúng với phiên giả lập. Chưa thử điện thoại vật lý, trình đọc màn hình, Firefox, WebKit, đăng nhập thật hay backend sản xuất.
