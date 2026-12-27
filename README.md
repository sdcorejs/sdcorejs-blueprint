# Blueprint · bàn giao Product và Angular

[PR #26](https://github.com/sdcorejs/sdcorejs-blueprint/pull/26) ở [`6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23`](https://github.com/sdcorejs/sdcorejs-blueprint/commit/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23). Ngày kiểm 27/12/2026. [Tái lập và quay lui](rerun.md) · [Mã kiểm SHA-256](SHA256SUMS.txt) · [Kết quả từng lệnh](logs/results.json) · [Đối chiếu source](source.json).

| Phạm vi | Commit |
|---|---|
| [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) | [Trạng thái phiên, test và tài liệu](https://github.com/sdcorejs/sdcorejs-blueprint/commit/5e14ca53e066c6c3c9c53bf1fa5d6ac0de4a0f95) · [Nhãn Lưu ý trên site](https://github.com/sdcorejs/sdcorejs-blueprint/commit/efdee5303e72989ae6841cdfe5f0bcfd27286834) · [Quan sát qua khoảng chặn bấm lặp của SdButton](https://github.com/sdcorejs/sdcorejs-blueprint/commit/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23) |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | [Ma trận, bundle, bootstrap, CI và hướng dẫn](https://github.com/sdcorejs/sdcorejs-blueprint/commit/3f736714f3bc62db88cf33834d89f7b83ef8cb80) |

Đã fetch `origin/main` ban đầu tại [b78ae14](https://github.com/sdcorejs/sdcorejs-blueprint/commit/b78ae149071b4f0581f4323bc76bc20dd791fa2c). Sau khi [PR #25](https://github.com/sdcorejs/sdcorejs-blueprint/pull/25) cập nhật HANDOFF, nhánh tích hợp lấy [dd74fea](https://github.com/sdcorejs/sdcorejs-blueprint/commit/dd74feaf1d4202a1fe5debc9e801e4e740ff0dec) làm gốc. Bản đối chứng giữ manifest và lock của b78ae14. Bản stable tách thư mục, lock, cài đặt và output. 262/264 tệp theo dõi khớp từng byte với SHA cuối, hai tệp khác là manifest và lock Angular. Giữ nguyên hợp đồng HTTP, thư viện, Agent, preflight, bản React dùng chung, timeout và số lần retry của CI.

## Nghiệm thu từng AC

| Issue | AC gốc | Đạt / Chưa đạt / Chưa kiểm chứng | Link bằng chứng | Việc còn lại |
|---|---|---|---|---|
| [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) | Với GET đối chiếu trả 409 theo hợp đồng Product, thông báo cách giữ nội dung và tải lại trang. Dừng mời thử lại GET cùng scope. Không tự xóa nháp, chuyển scope, tăng phiên bản hoặc gửi thêm PUT. | Đạt | [GET 409 đầu](./baseline/product/Desktop-Chrome/get409/product.json) · [thử lại](./baseline/product/Pixel-7/retry409/product.json) | Không còn trong AC. |
| [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) | Xử lý cả lần GET tự động và lần người dùng bấm thử lại. Lỗi mạng hoặc 5xx vẫn được retry GET. PUT 409 trực tiếp, PUT 412 → GET 200 và chấp nhận phiên bản mới giữ đúng hành vi hiện tại. | Đạt | [Các chuỗi HTTP và ảnh](./baseline/product/README.md) | Không còn trong AC. |
| [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) | Thêm test Angular và ít nhất một E2E qua Nest/PostgreSQL xác minh thứ tự request và DB không bị ghi ngoài ý muốn. Chạy lại Product/Sales qua hai frontend. Đính kèm log rút gọn và ảnh hai viewport. | Đạt | [PostgreSQL](./logs/baseline-nestjs-consumer-test-e2e.txt) · [stable](./stable/product/README.md) | Không còn trong AC. |
| [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) | Bổ sung phân biệt lỗi phiên và lỗi tạm thời khi đối chiếu trong tài liệu nguồn, nội dung site và checklist. Chạy check:sync. | Đạt | [Site](./site/README.md) · [check:sync](./logs/baseline-site-check-sync.txt) | Không còn trong AC. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Duy trì kiểm chứng bộ đã khóa và có lượt riêng kiểm tra phiên bản stable tương thích cho greenfield. Ghi manifest, lock, Node và kết quả của từng bộ. Lỗi bộ thử không được báo thành đạt chỉ vì CI baseline xanh. | Đạt | [Phiên bản đã cài](./baseline/install/installed.json) · [registry](./stable/install/selection.json) · [SHA-256](./SHA256SUMS.txt) | Không còn trong AC. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Bộ kiểm đọc đúng stats của lần build hiện tại trên cả hai builder. Có test thiếu stats, stats cũ còn sót hoặc sai cấu trúc. Giữ nguyên các kiểm tra lazy graph và không có test/JIT. | Đạt | [Test](./logs/final-matrix.txt) · [AOT](./logs/stable-angular-consumer-check.txt) | Không còn trong AC. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Hướng dẫn bootstrap tương thích từng dòng Core hoặc dùng bản Core đã xử lý nạp muộn. Test tên truy cập của cả Trang trước và Trang sau khi mở trực tiếp trên desktop và mobile, không đổi locator sang CSS để tránh lỗi. | Đạt | [Host, DOM, ảnh](./list.md) | Theo dõi [Core Angular #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) riêng. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Chạy build, Angular E2E và liên ứng dụng với Nest/PostgreSQL. Đồng bộ tài liệu nguồn, site và check:sync nếu đổi hướng dẫn. Lưu log, ảnh và tên truy cập đã làm sạch. | Đạt | [Kết quả](./logs/results.json) · [site](./site/README.md) | Không còn trong AC. |

## #23 · Product 101

Trên bộ khóa, trước khi sửa cả hai lần GET 409 đều để lại nút thử tải lại. [Unit](logs/red-unit.txt) 14 đạt và 2 trượt. [Angular E2E](logs/red-angular.txt) trượt 2/2. [Nest và PostgreSQL](logs/red-nest.txt) trượt 4/4 trên hai kích thước, xem [ảnh và DB trước sửa](red/product/README.md). Các lệnh tái hiện trả 1. Xem [test Angular](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/src/modules/mdm/features/product/pages/update/update.component.spec.ts) và [test trình duyệt](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/save-outcome.e2e-spec.ts).

Sau sửa, mỗi ca bắt đầu bằng Táo v1 với nháp “Táo xanh”. Ngoại trừ PUT 409 trực tiếp, một cập nhật đồng thời trong PostgreSQL chuyển dữ liệu thành “Táo đỏ” v2. PUT đầu có If-Match 1. B là baseline, S là stable. Cột đầu đếm request chi tiết từ khi bấm Lưu đến trước quyết định. Mở log cho chuỗi đầy đủ.

| Sau Lưu lần đầu | Trạng thái trước quyết định | PostgreSQL → sau khi lưu chủ động | Ảnh và HTTP, DB |
|---|---|---|---|
| PUT 409 (1) | Giữ nháp, mời sao chép và tải lại. Không GET. | Táo v1 → Táo xanh v2 | [B Desktop](./baseline/product/Desktop-Chrome/put409/session.png) [log](./baseline/product/Desktop-Chrome/put409/product.json) · [B Pixel](./baseline/product/Pixel-7/put409/session.png) [log](./baseline/product/Pixel-7/put409/product.json) · [S Desktop](./stable/product/Desktop-Chrome/put409/session.png) [log](./stable/product/Desktop-Chrome/put409/product.json) · [S Pixel](./stable/product/Pixel-7/put409/session.png) [log](./stable/product/Pixel-7/put409/product.json) |
| PUT 412 → GET 200 (2) | Khóa Lưu, đối chiếu nháp với v2. Chỉ đổi sau khi chấp nhận. | Táo đỏ v2 → Táo xanh v3 | [B Desktop](./baseline/product/Desktop-Chrome/compare/comparison.png) [log](./baseline/product/Desktop-Chrome/compare/product.json) · [B Pixel](./baseline/product/Pixel-7/compare/comparison.png) [log](./baseline/product/Pixel-7/compare/product.json) · [S Desktop](./stable/product/Desktop-Chrome/compare/comparison.png) [log](./stable/product/Desktop-Chrome/compare/product.json) · [S Pixel](./stable/product/Pixel-7/compare/comparison.png) [log](./stable/product/Pixel-7/compare/product.json) |
| PUT 412 → GET 503 hoặc mất mạng → GET 200 (3) | Thử lại chỉ đọc, sau đó đối chiếu và chấp nhận. | Táo đỏ v2 → Táo xanh v3 | [503 B Desktop](./baseline/product/Desktop-Chrome/retry503/comparison.png) [log](./baseline/product/Desktop-Chrome/retry503/product.json) · [503 B Pixel](./baseline/product/Pixel-7/retry503/comparison.png) [log](./baseline/product/Pixel-7/retry503/product.json) · [503 S Desktop](./stable/product/Desktop-Chrome/retry503/comparison.png) [log](./stable/product/Desktop-Chrome/retry503/product.json) · [503 S Pixel](./stable/product/Pixel-7/retry503/comparison.png) [log](./stable/product/Pixel-7/retry503/product.json) · [Mạng B Desktop](./baseline/product/Desktop-Chrome/offline/comparison.png) [log](./baseline/product/Desktop-Chrome/offline/product.json) · [Mạng B Pixel](./baseline/product/Pixel-7/offline/comparison.png) [log](./baseline/product/Pixel-7/offline/product.json) · [Mạng S Desktop](./stable/product/Desktop-Chrome/offline/comparison.png) [log](./stable/product/Desktop-Chrome/offline/product.json) · [Mạng S Pixel](./stable/product/Pixel-7/offline/comparison.png) [log](./stable/product/Pixel-7/offline/product.json) |
| PUT 412 → GET 409 (2) | Giữ GET, đổi phiên ở DB rồi thả GET. Ẩn thử lại, khóa Lưu. | Táo đỏ v2 → Táo xanh v3 | [B Desktop](./baseline/product/Desktop-Chrome/get409/session.png) [log](./baseline/product/Desktop-Chrome/get409/product.json) · [B Pixel](./baseline/product/Pixel-7/get409/session.png) [log](./baseline/product/Pixel-7/get409/product.json) · [S Desktop](./stable/product/Desktop-Chrome/get409/session.png) [log](./stable/product/Desktop-Chrome/get409/product.json) · [S Pixel](./stable/product/Pixel-7/get409/session.png) [log](./stable/product/Pixel-7/get409/product.json) |
| PUT 412 → GET 503 → GET 409 (3) | Đổi phiên sau 503 rồi bấm thử lại. Ẩn thử lại, khóa Lưu. | Táo đỏ v2 → Táo xanh v3 | [B Desktop](./baseline/product/Desktop-Chrome/retry409/session.png) [log](./baseline/product/Desktop-Chrome/retry409/product.json) · [B Pixel](./baseline/product/Pixel-7/retry409/session.png) [log](./baseline/product/Pixel-7/retry409/product.json) · [S Desktop](./stable/product/Desktop-Chrome/retry409/session.png) [log](./stable/product/Desktop-Chrome/retry409/product.json) · [S Pixel](./stable/product/Pixel-7/retry409/session.png) [log](./stable/product/Pixel-7/retry409/product.json) |

Ảnh chi tiết các bước nháp, lỗi tạm thời, đối chiếu hoặc đổi phiên, chấp nhận hoặc tải lại, sau lưu có tại [baseline](baseline/product/README.md) và [stable](stable/product/README.md). [Test và truy vấn DB](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/nestjs-consumer/e2e/product.spec.mjs) dùng Nest, gateway và PostgreSQL thật. Chỉ mô phỏng 503 hoặc ngắt kết nối cho lần đọc tạm thời. Ở nhánh đầu, Playwright giữ GET và chỉ chuyển tiếp sau khi DB thay scope. Ở nhánh sau, đổi scope sau khi đã nhận 503. Nest trả 409 và 412.

- Cả hai GET 409 giữ nguyên chuỗi “Táo xanh” trong ô có focus, chỉ một PUT, không đọc lại quyền, không đổi scope hay ghi v3. Không còn nút thử đọc hoặc chấp nhận. Thông báo hướng dẫn sao chép trước khi tải lại. Riêng PUT 409 trực tiếp giữ nguyên cách xử lý cũ, Lưu vẫn bật nhưng không tự gửi hay tự đọc.
- Khi lỗi tạm thời, nút thử đọc xuất hiện và Lưu bị khóa. Khi đối chiếu thành công, phải bấm “Bỏ bản nháp và dùng phiên bản mới”. Lúc đó form nhận “Táo đỏ”. Thao tác nhấn Enter kiểm tra nút có focus trước khi kích hoạt.
- Khi đổi phiên, người dùng cần tải lại trang, đọc quyền một lần và GET 200 bằng scope mới. Sau khi nhập lại nháp, chủ động Lưu mới có PUT 200 rồi GET 200. If-Match bằng 1 ở ca trực tiếp, bằng 2 ở các ca còn lại. JSON chỉ ghi số và quan hệ của scope, không giữ header gốc.

## #24 · Hai bộ npm đã phát hành

| Bộ | Framework và compiler | CLI và build | Material, CDK, date-fns adapter | Core UI và utils | TS | Stats và main |
|---|---|---|---|---|---|---|
| [Baseline](baseline/install/installed.json) | 22.1.6 | 22.1.7 | 22.1.6 | 22.3.1 và 1.2.5 | 6.0.3 | [stats.json](logs/baseline-angular-consumer-check.txt) · main-R7JCJAX2.js |
| [Stable](stable/install/installed.json) | 22.3.4 | 22.3.2 | 22.3.5 | 22.3.14 và 1.3.2 | 6.0.3 | [browser-stats.json](logs/stable-angular-consumer-check.txt) · main-TUYZ44GG.js |

Các giá trị sau thuộc tệp gốc dùng khi cài. Trong bản đính kèm, chỉ địa chỉ liên hệ ở metadata deprecated của glob 7.2.3 được lược bỏ. Xem [checksum trước và sau](lock-checksums.json) cùng [lệnh khôi phục](rerun.md). Đã khôi phục và đối chiếu đúng SHA-256 cả ba bản sao.

| Tệp | SHA-256 gốc |
|---|---|
| [Baseline manifest](baseline/install/package.json) | `58fb5965b3861fc405aed709b812816d6069a2664e45b651a3adaf4c99dc06b9` |
| [Baseline lock](baseline/install/package-lock.json) | `ad5500a4593f5d7226ad5f684048e2e5d3005efb2b9a4bec5802545ecb0251d9` |
| [Stable manifest](stable/install/package.json) | `cfd03426a3c6fff4c6e0106f2b43d0f1c749ad3674401baf36a40f23701fb696` |
| [Stable lock](stable/install/package-lock.json) | `b2938a3f20983452dcbfe603df4bc58b2b9de3e767705e27becbd093fa8a35ec` |

[Registry npm](https://registry.npmjs.org/) được đọc ngày 27/12/2026. [Lựa chọn local](stable/install/selection.json) · [lựa chọn CI](ci/install/selection.json) · [cài đặt](logs/setup-stable.txt). Cùng 18 gói được chọn, cả hai checksum của stable trùng nhau ở CI, local và đối chứng mặc định. Các nhóm framework, tooling và Material chọn cùng phiên bản trong nhóm, kiểm đủ adapter, peer, engines, integrity và cờ deprecated. TypeScript 7.1.2 và 7.0.2 bị loại vì compiler-cli cần `>=6.0 <6.1`. Stable dùng RxJS 7.8.2, tslib 2.9.1, date-fns 4.4.0. Cảnh báo dependency bắc cầu vẫn còn. Giữ nguyên bộ khóa lịch sử.

[Bộ kiểm cũ](logs/default-stable-build.txt) tìm stats.json và dừng ENOENT sau khi builder mới xuất browser-stats.json. [Test trước sửa](logs/red-stats.txt) có 6 đạt, 9 trượt. [Sau sửa](logs/final-matrix.txt) đạt 16 ca stats và 4 ca registry, gồm hai fixture lịch sử. Mốc thời gian từ bước prepare chỉ có hiệu lực một lần. Kiểm đúng một tệp, độ mới, JSON, bản đồ input/output, kích thước main và index. Giữ kiểm static graph, bốn trang lazy và loại test/JIT. [Test gateway](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/nestjs-consumer/e2e/build.spec.mjs) so SHA-256 của HTML và JS đang phục vụ với dist rồi so ng-version với lock.

| Host | 22.3.1 | 22.3.14 |
|---|---|---|
| Mặc định | [2/2 đạt](logs/default-baseline.txt), catalog đồng bộ | [0/2 đạt](logs/default-stable.txt), cả hai tên trống |
| Host Blueprint ở SHA cuối | 2/2 đạt, không có initialize | 2/2 đạt, chờ initialize() trước bảng đầu tiên |

[Xem 8 lần mở lạnh và các trạng thái](list.md). Mỗi bộ kiểm cả hai tên theo role, Enter, focus, lọc, sắp xếp, vào chi tiết và quay lại trên desktop và Pixel 7. API danh sách dùng mock. Đây là xử lý khởi động ở host. Chưa có bằng chứng rằng Core 22.3.14 tự cập nhật tên sau khi catalog nạp trễ.

**Candidate chưa kiểm chứng.** Lúc 2026-12-27 07:00:29 UTC, [Core Angular #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) chưa có tarball v22 kèm nguồn và SHA-256. Cả hai job dùng bản npm đã phát hành, không cài artifact Core.

## Local trên Windows

Windows x64 build 26200, Node 24.19.0, npm 11.20.0, Playwright 1.63.0, Chromium headless 153.0.8010.12, Vitest 4.1.12. [Phiên bản cài đặt baseline](baseline/install/installed.json) và [stable](stable/install/installed.json) đối chiếu dependency trực tiếp của từng app với lock. Cả hai dùng Next 16.5.1, React 19.3.1, Nest 11.2.8, @sdcorejs/nestjs 1.4.1, TypeORM 0.3.31 và embedded-postgres 17.12.0-beta.19.

Đường dẫn lệnh dưới đây dùng `npm --prefix validation/<app> run <script>`. Riêng site dùng `npm --prefix site run <script>`. Các số được ghi theo thứ tự đạt / trượt / bỏ qua. Các bước trong bảng trả 0. [Log và thời lượng](logs/results.json).

| App và script | Baseline | Stable |
|---|---|---|
| angular-foundation check | [TypeScript, Sass, DI, HTTP, lazy, 31 ca lint](logs/baseline-angular-foundation-check.txt) | [Cùng kiểm tra](logs/stable-angular-foundation-check.txt) |
| angular-consumer check | [16/0/0 unit, AOT, 89/0/0 E2E](logs/baseline-angular-consumer-check.txt) | [16/0/0 unit, AOT, 89/0/0 E2E](logs/stable-angular-consumer-check.txt) |
| nextjs-consumer check | [4/0/0 và 38/0/0](logs/baseline-nextjs-consumer-check.txt) | [4/0/0 và 38/0/0](logs/stable-nextjs-consumer-check.txt) |
| nestjs-consumer check | [42/0/0](logs/baseline-nestjs-consumer-check.txt) | [42/0/0](logs/stable-nestjs-consumer-check.txt) |
| nestjs-consumer test:e2e | [24/0/0](logs/baseline-nestjs-consumer-test-e2e.txt) | [24/0/0](logs/stable-nestjs-consumer-test-e2e.txt) |
| site check:sync | [53 trang, 33 thư mục, 46 Markdown, 109 block](logs/baseline-site-check-sync.txt) | [Cùng kiểm tra](logs/stable-site-check-sync.txt) |
| site check | [25/0/0 unit, 154/0/10 browser](logs/baseline-site-check.txt) | [25/0/0 unit, 154/0/10 browser](logs/stable-site-check.txt) |

Cài bằng npm ci kèm optional. Stable tạo lock riêng và cài với engine-strict cùng strict-peer-deps. Các lượt [foundation](logs/fresh-angular-foundation.txt), [Next](logs/fresh-nextjs-consumer.txt), [Nest](logs/fresh-nestjs-consumer.txt) và [site](logs/fresh-site.txt) dùng thư mục riêng. [Preflight Nest](logs/preflight.json) trên fixture trả 0, problems và review đều trống. [Lệnh đối chiếu cho Agent](rerun.md). Không thử dự án sinh bên ngoài.

## GitHub Actions

[Angular, stable và site](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52068972102) · [NestJS, Product và Sales](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52068972094) · [React và Next.js](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52068972132). 9/9 job đạt ở HEAD nêu trên. [Cây mã nguồn CI](ci/merge.json) ở commit ghép thử `e81fe1cf62d452cc77cc69a614d95357cdc35d18` có cha là dd74fea và 6f57a67, cùng tree với HEAD. Đây là checkout của GitHub Actions cho pull request. PR vẫn mở. [Đối chiếu artifact](ci/verification.json) gồm từng job, 24 ca Product 101, HTTP, trạng thái DB, tên tệp theo bước và SHA-256 ảnh CI.

| Lượt | Hệ điều hành và runtime | Kết quả kiểm riêng |
|---|---|---|
| [Angular baseline](ci/52068972102.json) | Ubuntu 26.04.1 x64, Node 24.19.0, npm 11.17.0 | [Foundation](ci/foundation.txt), [stats 16, E2E 89](ci/consumer.txt), [unit 16 và Chromium](ci/consumer-browser.txt), [site 25, 154 đạt, 10 bỏ qua](ci/site.txt) |
| [Nest baseline](ci/52068972094.json) | Ubuntu 26.04.1, Node 24.24.0, npm 11.21.3 ở sales | [42 và 24](ci/sales.txt), [image](ci/image.txt) |
| [React và Next](ci/52068972132.json) | Ubuntu 26.04.1, Node 24.24.0, npm 11.21.3 | [Foundation 11](ci/react-foundation.txt), [SPA 6](ci/react-spa.txt), [Next 4 và 38](ci/nextjs-consumer.txt) |
| [Stable độc lập](ci/stable.txt) | Ubuntu 26.04.1, Node 24.19.0, npm 11.17.0 | [Unit 16 và Chromium](ci/stable-browser.txt), ma trận 20, Angular 89, Next 4 và 38, Nest 42 và 24, foundation, sync, site 25 và 154 đạt, 10 bỏ qua. [Manifest](ci/install/package.json) và [lock](ci/install/package-lock.json) |

Các bước kiểm trên CI đạt với 0 lỗi. Mỗi lượt site bỏ qua 10 ca ở project mobile do [điều kiện của bộ test](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/site/e2e/site.spec.mjs) cho các ca có viewport riêng, phím desktop hoặc cây thư mục. Giữ nguyên điều kiện. So sánh kết quả riêng của hai bộ, không cộng các ca lặp.

## Đồng bộ Markdown ↔ UI

[Angular Services](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/angular/project-structure/services.md) · [Nest Product](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/nestjs/product.md) · [Angular Testing](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/angular/project-structure/testing.md) · [README consumer](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/README.md) · [README Nest](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/nestjs-consumer/README.md) · [HANDOFF](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/HANDOFF.md). [Ánh xạ trang](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/site/page-map.json) · [Ảnh ba trang ở bảy kích thước và DOM](site/README.md) · [Kiểm focus và Space](logs/screens.txt). Site build 53 trang và 204 tệp code. Các thay đổi tập trung ở bp-services, nest-product, bp-testing và mục nghiệm thu.

## Phạm vi và các lần chạy cần lưu ý

Product và [Sales](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/nestjs-consumer/e2e/order.spec.mjs) chạy cả hai chiều Angular và Next qua API Nest và PostgreSQL cục bộ. Các lần chạy có thư mục riêng, gateway không dùng lại server. Phiên người dùng và tenant là fixture thử. Test riêng Angular dùng API Product mô phỏng và Sales cục bộ, tách với lượt liên ứng dụng. Viewport 1280×720 và Pixel 7 giả lập 412×839. Không kiểm điện thoại thật, Firefox/WebKit, IdP, PostgreSQL quản lý từ xa hay dịch vụ ngoài môi trường thử.

- Khi xây lock lần đầu, strict-peer-deps ở bước dựng cây vướng nhánh WASM tùy chọn của OXC. Dùng npm dựng lock chuẩn rồi áp strict-peer-deps lúc npm ci, kiểm npm ls --all. Không dùng force hoặc legacy-peer-deps.
- [Lượt Product ban đầu sau sửa](logs/green23-nest.txt) có 11/12 đạt. Giới hạn việc chặn mạng vào đúng các ca cần tạo lỗi hoặc giữ GET rồi [kiểm lại đạt 12/12](logs/green23-nest-b.txt), [unit 16/16](logs/green23-unit.txt) và [Angular E2E tập trung 7/7](logs/green23-angular.txt). Ở [CI trước SHA cuối](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52068050735), ca compare desktop trượt sau chấp nhận. SdButton chặn bấm lặp trong 300 ms. Test hiện quan sát hết 301 ms và xác nhận số PUT trước khi lưu lại đúng một lần. Các job ở SHA cuối dùng nguyên timeout, không thử lại tự động.
- [Site baseline lần đầu ở HEAD](logs/initial-baseline-site.txt) trả 0 với 153 đạt, 1 không ổn định và 10 bỏ qua. Kiểm tra cuộn ngang ở bp-routes trên mobile trượt lần đầu rồi đạt ở lần thử lại có sẵn của site. [Năm lần chạy riêng không retry](logs/bp5-confirm.txt) đều đạt. Trang, test và cấu hình này không thay đổi so với b78ae14. Bảng trên ghi lần chạy toàn bộ sau đó.
