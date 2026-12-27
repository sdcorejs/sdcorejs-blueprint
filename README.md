# Blueprint #24 · kiểm chứng gói thử Core Angular 22.3.16

Ngày 27/12/2026, UTC+7 · [Yêu cầu Blueprint](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) · [Gói do Core #239 cung cấp](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162) · [Ảnh và DOM](gallery.md) · [Chạy lại và hoàn tác](rerun.md) · [SHA-256 từng tệp](SHA256SUMS.txt)

**Chưa thể thay Core trực tiếp.** Cả hai bản sao đều dừng ở 4 lỗi TypeScript khi biên dịch Product. Sau khi chuyển riêng 5 dòng ở 2 tệp Product sang API `search`, cả hai host đều có tên truy cập đúng khi mở lạnh và khi tệp dịch về trễ. Mỗi host còn 10 ca E2E gốc trượt ở hộp thoại rời trang. Tất cả kết quả dùng trình duyệt bên dưới đều có điều kiện là đã áp dụng [patch thử](candidate-only.patch).

## Xác minh trước khi cài

- Chủ kho cung cấp [tarball](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/826844e82aa5abc293628a296779f5a636a5b99b/sdcorejs-angular-22.3.16.tgz) và [manifest](https://github.com/sdcorejs/sdcorejs-angular/blob/826844e82aa5abc293628a296779f5a636a5b99b/package-proof.json) tại commit `826844e82aa5abc293628a296779f5a636a5b99b`. [Thông tin tệp từ GitHub](github-file.json), [bản manifest](package-proof.json) và [đối chiếu nguồn](provenance.json) cùng chỉ tới gói thử `@sdcorejs/angular@22.3.16`, dung lượng 7.388.921 byte.
- SHA-256 đo được `1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c` trùng với công bố và manifest. Git blob của tarball `03a0fb79b114a117cb095a25fe9c8f7db214ad68` và của manifest `c876f4e17f639d31a641b70509b4f1ac468cadf3` đều trùng GitHub. Đã kiểm tên, phiên bản, đường dẫn tệp và SHA-512 integrity.
- Nguồn [Core PR #240](https://github.com/sdcorejs/sdcorejs-angular/pull/240) tại [`814a2337e3ddf4a030b4c97132e58be5e1b3234d`](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d). [CI nguồn](https://github.com/sdcorejs/sdcorejs-angular/actions/runs/52068351504/job/160997136462) đạt [7/7 job](core-jobs.json) tại [cùng SHA](core-run.json). Core tạo gói cục bộ bằng `scripts/deploy.ps1 -PatchVersion 3.16 -DryRun -SkipInstall`. CI xác nhận mã nguồn. Tệp thử do Core tự đóng gói, chưa phát hành và chưa có chứng thực build từ Actions.
- Đã so byte của hai module JS table và i18n giữa gói và bản cài. Hai nguồn `table.component.ts`, `i18n.service.ts` trong source map trùng blob mã nguồn ở SHA trên khi chuẩn hóa CRLF. Đã tìm cả hai module trong output AOT và đối chiếu SHA-256 tệp main cùng tệp tiếng Việt do trình duyệt nhận. Phạm vi này chưa xác minh khả năng tái lập từng byte của toàn bộ bản build upstream.

## Môi trường và phạm vi thay đổi

[Blueprint `fb4acb5f0fda9b73e03186b7992714c802ee1880`](https://github.com/sdcorejs/sdcorejs-blueprint/commit/fb4acb5f0fda9b73e03186b7992714c802ee1880) đã chứa [PR #26](https://github.com/sdcorejs/sdcorejs-blueprint/pull/26) trước khi kiểm. Git tree `ed0256d6dc1e7570ab27aafa332bbdcfa69fb477` giống [HEAD đã chạy CI](https://github.com/sdcorejs/sdcorejs-blueprint/commit/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23). Hai thư mục được tách riêng cả source, cài đặt, dist, kết quả và tiến trình phục vụ.

| Host | Bootstrap | Manifest và lock | Xác minh cài đặt và bundle |
|---|---|---|---|
| Mặc định | Chỉ dùng [main.ts từ b78ae14](https://github.com/sdcorejs/sdcorejs-blueprint/blob/b78ae149071b4f0581f4323bc76bc20dd791fa2c/validation/angular-consumer/src/main.ts), không chờ i18n | [package.json](default/package.json) · [lock](default/package-lock.json) | [Phiên bản, hash](default/install.json) · [AOT](default/bundle.json) |
| Có initializer | [main.ts từ fb4acb5](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/main.ts) gọi initialize khi API có sẵn | [package.json](initializer/package.json) · [lock](initializer/package-lock.json) | [Phiên bản, hash](initializer/install.json) · [AOT](initializer/bundle.json) |

Windows 11 x64 build 26200, Node 24.19.0, npm 11.20.0, Angular 22.3.4, CLI/build 22.3.2, Material/CDK/adapter 22.3.5, utils 1.3.2, TypeScript 6.0.3, Vitest 4.1.12, Playwright 1.63.0 và Chromium headless 153.0.8010.12. Hai bản xuất phát từ cùng [fixture stable](https://github.com/sdcorejs/sdcorejs-blueprint/blob/787702f934d0b1f08cc6e12197283f33df9e95b6/stable/install/installed.json). Chỉ đổi dependency trực tiếp của Core sang `file:sdcorejs-angular-22.3.16.tgz`. Cây phụ thuộc chuyển parse5 lồng 7.3.0 sang 8.1.1 có sẵn ở gốc, bỏ hai mục lồng parse5 và entities 6.0.1. Hai lần cài strict peer, strict engine và `npm ls --all` đều trả 0.

| SHA-256 | Giá trị giống nhau ở hai bản |
|---|---|
| Manifest thử | `4ff5d4ce8b36463a1ca105e38ba72fe9173c020420c3f06bc73e15c3590dd2c0` |
| Lock dùng khi chạy | `7efbc856fd22a622648279038f39280fb2c913fb2a7f2242b27cf62afe57ad4a` |
| Lock sau khi lọc metadata liên hệ của glob | `81ae263ca3222167db4d50673f1f140ebafd8d20aa0d4386d61453271cf08680` |

Đã phục hồi thử cả hai lock từ bản đính kèm theo [hướng dẫn](rerun.md) và kiểm được đúng digest gốc. So [trước](before.json) với [sau](after.json), baseline Core 22.3.1 và stable 22.3.14 giữ nguyên manifest, lock, main.ts và phiên bản Core cài đặt. Không chạy lại hai bộ này trong lượt thử. [Kết quả trước đây](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24#issuecomment-8114408395) và [9 job Blueprint tại PR #26](https://github.com/sdcorejs/sdcorejs-blueprint/blob/787702f934d0b1f08cc6e12197283f33df9e95b6/ci/verification.json) không bao gồm tarball.

## Kết quả cục bộ

[Xem tất cả lệnh, mã thoát, số ca và thời gian](commands.json). Log trích các dòng liên quan sau khi loại dữ liệu máy và cấu hình riêng. Lượt đầu chạy `check` và chạy riêng `build`. Lượt sau giữ toàn bộ test, timeout và locator gốc. Ngoài manifest, lock, main.ts và hai tệp trong patch, 259 tệp tracked còn lại khớp Git theo từng byte.

| Phép thử | Mặc định | Có initializer |
|---|---|---|
| Mã Product gốc | [check 1](logs/default-angular.txt) · [build 1](logs/default-original-build.txt) | [check 1](logs/initializer-angular.txt) · [build 1](logs/initializer-original-build.txt) |
| Sau khi chuyển API | [Diff và hash](default/adaptation.json) · [16 unit đạt, AOT đạt](logs/default-adapted.txt) | [Diff và hash](initializer/adaptation.json) · [16 unit đạt, AOT đạt](logs/initializer-adapted.txt) |
| E2E gốc sau patch, mã thoát 1 | [79 đạt, 10 trượt, 0 bỏ qua](default/unsaved/summary.json) | [79 đạt, 10 trượt, 0 bỏ qua](initializer/unsaved/summary.json) |
| Bổ sung, mã thoát 0 | [6/6 đạt](logs/default-probe.txt) | [6/6 đạt](logs/initializer-probe.txt) |
| Liên ứng dụng sau patch, mã thoát 0 | [24/24 đạt](logs/default-api.txt) | [24/24 đạt](logs/initializer-api.txt) |

**Biên dịch.** [Bốn lỗi](compatibility.json) trên mỗi host gồm TS2344 ở kiểu snapshot, TS2353 khi phục hồi bộ lọc, TS2339 khi đọc yêu cầu và TS2353 ở cấu hình bảng. Gói này dùng [search](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v22/projects/sdcorejs-angular/components/table/sd-table.md#L557) thay cho `quickSearch`. Lượt gốc chưa tạo được ứng dụng để chạy E2E. Patch chỉ điều chỉnh trường cấu hình và lưu/khôi phục toàn bộ đối tượng tìm kiếm trong bản sao. Cả hai bản AOT dùng browser-stats.json khớp main, giữ phân tách module, bốn trang lazy, loại test và JIT.

**Nhãn phân trang.** [Ca gốc](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/responsive.e2e-spec.ts#L4-L66) mở lạnh `/alpha/product` trên desktop 1280×720 và Pixel 7 mô phỏng 412×839. Có đúng hai tên theo role button “Trang trước”, “Trang sau”. Sau khi đặt focus, Enter đi 0 → 1 → 0. Tìm 29, sắp tăng, mở chi tiết rồi Back giữ truy vấn và focus ALPHA-29. Xóa bộ lọc trả lại cả hai tên. [Tất cả trạng thái](gallery.md).

| [Giữ tệp dịch vi](catalog.spec.ts) | Trong lúc chờ | Sau khi thả tệp thật |
|---|---|---|
| Mặc định | Có danh sách, nút Previous page và Next page | Hai phần tử DOM được giữ nguyên, tên chuyển sang tiếng Việt, giữ focus. [Desktop](default/late/1280x720/verified.json) · [Pixel](default/late/412x839/verified.json) |
| Có initializer | Chưa gọi API danh sách tại điểm quan sát | Chỉ gọi một lần cho trang đầu, có cả hai tên. [Desktop](initializer/late/1280x720/verified.json) · [Pixel](initializer/late/412x839/verified.json) |

**Rời trang.** Cả 10 ca trượt mỗi host thuộc [unsaved-changes](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/unsaved-changes.e2e-spec.ts#L31-L140), gồm 5 ca tạo và 5 ca sửa trên desktop. Test đang xử lý sự kiện dialog của trình duyệt. [Adapter trong Core](https://github.com/sdcorejs/sdcorejs-angular/blob/814a2337e3ddf4a030b4c97132e58be5e1b3234d/versions/v22/projects/sdcorejs-angular/services/unsaved-changes/src/unsaved-changes.tokens.ts#L19-L43) dùng hộp thoại trong trang. Cả 10 snapshot có “Ở lại” và “Bỏ thay đổi”. Sáu ca hết thời gian chờ, bốn ca Back/Forward sai URL mong đợi. Mỗi host có 2 ca tệp dịch trễ và 4 ca bổ sung bấm liên kết Quay lại rồi dùng Enter để giữ nháp hoặc rời trang, không phát sinh request ghi. Các ca bổ sung dùng [cấu hình riêng](candidate.config.ts), chưa kiểm hết điều hướng lịch sử, đổi module và sau lỗi lưu. Vẫn tính cả 10 lỗi gốc.

**Tích hợp.** [Kiểm tra dist thực tế](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/nestjs-consumer/e2e/build.spec.mjs) đối chiếu Core, lock, tên và SHA-256 của main. `main-CWR5H3XR.js` ở bản mặc định và `main-3GGXQOMB.js` ở bản có initializer khớp từng log. Mỗi host chạy 1 ca xác nhận build, 6 [Sales](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/nestjs-consumer/e2e/order.spec.mjs) và 17 [Product](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/nestjs-consumer/e2e/product.spec.mjs), gồm 12 ca Product 101 ở hai viewport. [Ảnh và log HTTP/DB](gallery.md) có cả GET 409 ngay và GET 409 sau thử lại. Phần này dùng Angular, Next.js, NestJS và PostgreSQL nhúng thật, dữ liệu và phiên thử, tạo lỗi 503 hoặc mất mạng có kiểm soát. Ca phân trang và hộp thoại dùng Core thật với API mô phỏng. Chưa thử trên điện thoại thật, trình đọc màn hình, IdP hay hạ tầng production.

**Kiểm tra chung.** Bản mặc định có [build Next](logs/default-next.txt) và [build Nest](logs/default-nest.txt) riêng. Ở bản có initializer, [Next](logs/initializer-next.txt) đạt 4 unit và 38 E2E, [Nest](logs/initializer-nest.txt) đạt 42 test, [preflight](preflight.json) không phát hiện vấn đề với consumer, [foundation](logs/initializer-foundation.txt) đạt. [Đồng bộ](logs/initializer-sync.txt) đạt 53 trang, 109 block. [Site](logs/initializer-site.txt) đạt 25 unit, 154 E2E, 10 ca được đánh dấu bỏ qua trên mobile. Các kiểm tra chung không xác nhận tính tương thích của dependency Angular.

## Đối chiếu tiêu chí Blueprint

[Issue đã đóng sau PR #26](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24#issuecomment-8122739263). Phần bổ sung này ghi riêng điều kiện cho **gói thử**. Không thay đổi kết luận [AC trước đây](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24#issuecomment-8114408395). Tại [main fb4acb5](https://github.com/sdcorejs/sdcorejs-blueprint/actions/runs/52122450267), consumer và stable đều đạt [CI](blueprint-ci.json) với các bộ tương ứng. Không có lượt CI Blueprint dùng tarball trong kết quả này.

| Issue | AC gốc | Kết quả | Bằng chứng | Việc còn lại |
|---|---|---|---|---|
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Duy trì kiểm chứng bộ đã khóa và có lượt riêng kiểm tra phiên bản stable tương thích cho greenfield. Ghi manifest, lock, Node và kết quả của từng bộ. Lỗi bộ thử không được báo thành đạt chỉ vì CI baseline xanh. | Đạt cho hai bộ gốc | [Trước](before.json) · [Sau](after.json) · [CI](blueprint-ci.json) · [Bản thử](commands.json) | Giữ riêng kết quả gói thử. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Bộ kiểm đọc đúng stats của lần build hiện tại trên cả hai builder. Có test thiếu stats, stats cũ còn sót hoặc sai cấu trúc. Giữ nguyên các kiểm tra lazy graph và không có test/JIT. | Đạt | [Hai builder, kiểm tra âm](https://github.com/sdcorejs/sdcorejs-blueprint/blob/787702f934d0b1f08cc6e12197283f33df9e95b6/logs/final-matrix.txt) · [AOT mặc định](default/bundle.json) · [AOT có initializer](initializer/bundle.json) | Gói này chỉ dùng builder mới. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Hướng dẫn bootstrap tương thích từng dòng Core hoặc dùng bản Core đã xử lý nạp muộn. Test tên truy cập của cả Trang trước và Trang sau khi mở trực tiếp trên desktop và mobile, không đổi locator sang CSS để tránh lỗi. | Đạt trong hai bản đã chuyển API | [Hướng dẫn](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/angular/project-structure/services.md) · [Ảnh và DOM](gallery.md) · [Kiểm tra nạp trễ](catalog.spec.ts) | Chưa kiểm được trình duyệt trên mã Product gốc do lỗi biên dịch. |
| [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) | Chạy build, Angular E2E và liên ứng dụng với Nest/PostgreSQL. Đồng bộ tài liệu nguồn, site và check:sync nếu đổi hướng dẫn. Lưu log, ảnh và tên truy cập đã làm sạch. | Chưa đạt trọn bộ với gói thử | [Lỗi biên dịch](compatibility.json) · [Mặc định](logs/default-adapted.txt) · [Có initializer](logs/initializer-adapted.txt) · [Lệnh](commands.json) | Trước khi nâng phiên bản cần xử lý API tìm kiếm và 10 ca rời trang, kiểm lại toàn bộ. Không thay đổi hướng dẫn dự án ở lượt này. |
