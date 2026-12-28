# Blueprint #30 · Core 22.3.15

Ngày 28/12/2026 tại Việt Nam. [Ticket #30](https://github.com/sdcorejs/sdcorejs-blueprint/issues/30) · [PR #31](https://github.com/sdcorejs/sdcorejs-blueprint/pull/31) · [Mã nguồn 9e3da51](https://github.com/sdcorejs/sdcorejs-blueprint/commit/9e3da517797a3155238f1d43d1b5f60afca5a345) · [Ảnh và dữ liệu](gallery.md) · [SHA-256](SHA256SUMS.txt)

[PR #29](https://github.com/sdcorejs/sdcorejs-blueprint/pull/29) đã merge tại [5c60827](https://github.com/sdcorejs/sdcorejs-blueprint/commit/5c6082727887a14bf2c7a6c968dbc5ac0918597c). PR #31 tách từ đúng commit này và để mở chờ review. [Bản GitHub ghép tạm để chạy CI](ci/checkout.json) có cùng cây tệp với 9e3da51. Báo cáo này lưu ở nhánh evidence riêng.

## Nghiệm thu

- [x] **AC1**. Khóa Core 22.3.15 từ npm và giữ Angular 22.1.6. Cài sạch, kiểm peer và engine nghiêm ngặt, kiểm cây dependency và build production AOT. [Nguồn gói](provenance.json) · [Phiên bản và checksum](installs.json) · [Chênh lệch lock](lock.json).
- [x] **AC2**. Đã bỏ workflow và script thử tarball 22.3.16 cùng hướng dẫn chạy. Giữ [workflow Angular](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/.github/workflows/angular-consumer.yml), bộ chọn stable, initializer, assertion và [các mốc API](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/validation/angular-consumer/scripts/core-contract.test.mjs). Ca 22.3.16 kiểm phiên bản ngay sau 22.3.15. [So sánh toàn bộ thay đổi](https://github.com/sdcorejs/sdcorejs-blueprint/compare/5c6082727887a14bf2c7a6c968dbc5ac0918597c...9e3da517797a3155238f1d43d1b5f60afca5a345).
- [x] **AC3**. Hai mẫu bảng dùng `filter.search`. Kiểm tra tên truy cập, lọc, tìm kiếm, sắp xếp, giữ truy vấn và focus qua Back. Kiểm cả hai lựa chọn khi điều hướng và xác nhận native khi reload hoặc đóng tab. [Baseline](baseline.md) · [Stable](stable.md) · [Ảnh site](gallery.md#tài-liệu-trên-site).
- [x] **AC4**. Chạy đủ 3 workflow PR, 9 job đạt. [Kết quả từng job và artifact](ci/results.json) · [Lệnh và kết quả local](commands.json). Workflow Pages chỉ xuất bản từ main. PR #31 chưa được merge hay triển khai.

## Kết quả

| Bộ kiểm tra | Local Windows x64 | GitHub Actions Ubuntu |
|---|---|---|
| Angular foundation | [Đạt](logs/baseline-angular-foundation.txt), [stable đạt](logs/stable-angular-foundation.txt) | [Đạt](ci/foundation.txt) |
| Ma trận, bundle và hợp đồng Core | [29/29](logs/baseline-angular-matrix.txt) gồm 25 test bundle và Core | [25/25 trên consumer](ci/consumer.txt) và [29/29 trên stable](ci/stable.txt), có test trùng |
| Angular 22.1.6 + Core 22.3.15 | [16 unit, AOT, 99 E2E](logs/baseline-angular.txt) | [16 unit, AOT, 99 E2E](ci/consumer.txt) |
| Angular 22.3.4 + Core 22.3.15 | [16 unit, AOT, 99 E2E](logs/stable-angular.txt) | [16 unit, AOT, 99 E2E](ci/stable.txt) |
| NestJS và PostgreSQL với hai frontend | Mỗi bộ 42 test và 24 E2E. [Baseline](logs/baseline-nestjs-consumer.txt) · [E2E](logs/baseline-integration.txt) · [Stable](logs/stable-nestjs-consumer.txt) · [E2E](logs/stable-integration.txt) | [Baseline](ci/sales.txt) và [stable](ci/stable.txt) cùng đạt 42 và 24 |
| React foundation và SPA | [11 test](logs/baseline-react-foundation.txt) và [6 E2E](logs/baseline-react-spa.txt) | [Foundation](ci/react-foundation.txt) và [SPA](ci/react-spa.txt) đạt |
| Next.js | Mỗi lượt đạt 4 test API và 38 E2E. [Baseline](logs/baseline-nextjs-consumer.txt) · [Stable](logs/stable-nextjs-consumer.txt) | [Next.js](ci/nextjs-consumer.txt) và [stable](ci/stable.txt) đạt |
| Site | [Baseline](logs/baseline-site.txt) và [stable](logs/stable-site.txt) đạt 25 test và 154 E2E mỗi lượt, bỏ qua 10 mỗi lượt | [Site](ci/site.txt) và [stable](ci/stable.txt) cùng số lượng |
| Image NestJS | Chỉ chạy trên CI | [Job image](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029091/job/161870380434) đạt |

[Angular và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029081) · [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029189) · [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52337029091). Mười ca site [được bỏ qua theo cấu hình](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/site/e2e/site.spec.mjs) gồm ca có bản mobile riêng, phím desktop, viewport đặt trong test hoặc cây thư mục chuyển thành dropdown.

## Gói npm và bản đã chạy

- [Core v3.15](https://github.com/sdcorejs/sdcorejs-angular/commit/814bae709528b6b48b680c12ccd61ec4f23e794a) và [job phát hành](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52282776714/job/161741311028). Gói npm 7.382.431 byte có SHA-256 `a5990cb60681616d92cb5571b5b61c1e913a76f8c4b9318812efd32be84fd1a5`. Đối chiếu lại các byte đã tải khi kiểm tương thích, manifest, SHA-512 của npm và lock, dữ liệu chứng thực cùng tag, commit và bốn module đã cài. Chưa xác minh chữ ký chứng thực bằng bên thứ ba.
- Chỉ Core đổi trong nhóm dependency trực tiếp. Lock thêm 56 đường dẫn, bỏ 176, đổi phiên bản ở 8 đường dẫn gồm Core và 7 mục gián tiếp. Các mục giữ nguyên phiên bản không đổi integrity. [Lệnh cài](logs/baseline-install.txt) · [npm ls --all](logs/baseline-ls.txt) · [Lựa chọn stable](selection.json).
- [Baseline](baseline/bundle.json) dùng `stats.json`. [Stable](stable/bundle.json) dùng `browser-stats.json`. Kiểm tệp JS mà gateway trả qua HTTP với bản AOT, phiên bản trong DOM và lock riêng của từng lượt. [Gateway baseline](baseline/gateway.json) · [Gateway stable](stable/gateway.json).
- Local dùng Windows x64, Node 24.19.0, npm 11.20.0, Playwright 1.63.0 và Chromium 153.0.8010.12. CI dùng Ubuntu 26.04.1, Node 24.19.0 và npm 11.17.0 ở job Angular consumer. Stable lấy phiên bản mới nhất tương thích vào thư mục riêng. Các bản ghi npm và CI chỉ chứa trường phục vụ đối chiếu.
- Khi đang gỡ script, [lượt foundation đầu](logs/early-foundation.txt) phát hiện README còn trỏ tới tệp đã xóa. Sau khi sửa liên kết, kiểm tra lại đạt ở cả local và CI. Còn cảnh báo Sass, CommonJS và gói gián tiếp bị đánh dấu deprecated.

## Phạm vi UI và dữ liệu

[Thư viện 814 ảnh](gallery.md) ghi 192 ảnh mỗi bộ cho cả Windows và Ubuntu, thêm 7 ảnh lọc mobile cho mỗi bộ ở Windows và 32 ảnh cho 4 trang hướng dẫn. Desktop 1280×720 và Pixel 7 giả lập 412×839. Site có thêm 1440×900 và 390×844. Kích thước là viewport CSS. Bộ lọc mobile bổ sung chạy ngoài 99 ca. Lượt chụp site ban đầu chờ một checkbox vắng mặt trên trang danh sách. Lượt cuối kiểm tra trực tiếp phần hướng dẫn, phiên bản, vùng hiển thị và cuộn ngang. Các bài E2E của repo giữ nguyên.

[So sánh baseline](ci/baseline/comparison.json) · [So sánh stable](ci/stable/comparison.json). Đã đối chiếu SHA-256 ZIP với GitHub Actions trước khi giải nén. Mỗi bộ gồm 192 PNG, 146 JSON, 20 luồng rời trang với 40 lần xác nhận và 12 luồng Product tích hợp. Đối chiếu URL, focus, request, hộp thoại, số lần ghi, form và DB theo các trường liệt kê trong JSON. Đây là kiểm tra hành vi theo dữ liệu ghi nhận.

Các trường trên khớp ở cả hai bộ. Riêng cờ vận chuyển của [ca đối chiếu trên desktop](ci/baseline/product/Desktop-Chrome/compare/product.json) khác một lần. Sau khi lưu, request thứ tư (GET) trong chuỗi HTTP của bước `saved` nhận 200 ở cả hai môi trường. CI baseline ghi thêm `net::ERR_ABORTED`. [Bản local](baseline/product/Desktop-Chrome/compare/product.json) và CI cùng ghi nhận “Táo xanh”, phiên bản 3 trong DB. Stable không có chênh lệch cờ vận chuyển.

**Sai lệch giao diện đã có trước PR này.** [Template danh sách](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/validation/angular-consumer/src/modules/mdm/features/product/pages/list/list.component.html#L2-L5) đặt “Tài liệu module” sau “Tạo mới”. Trên [desktop](baseline/list/1280x720/cold.png), liên kết phụ chiếm vị trí ngoài cùng bên phải. [Quy ước](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/angular/ui-patterns.md#L273) dành vị trí này cho hành động chính. [Test Alpha và Beta](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e3da517797a3155238f1d43d1b5f60afca5a345/validation/angular-consumer/e2e/specs/navigation.e2e-spec.ts#L10-L13) kiểm đường dẫn tài liệu. Tệp template giống nhau ở cả ba mốc trước và sau #29 và trên #31. Phần thứ tự hành động chưa được sửa trong đợt nâng baseline.

Playwright Product dùng HTTP fixture. Sales độc lập dùng HTTP và SQLite cục bộ. Bộ tích hợp chạy Angular và Next.js với NestJS và PostgreSQL nhúng, phiên giả lập và dữ liệu mẫu. Chưa kiểm thử IdP, backend sản xuất, điện thoại thật, trình đọc màn hình, Firefox hay WebKit.
