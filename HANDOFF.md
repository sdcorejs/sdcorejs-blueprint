# Handoff — SDCoreJS Blueprint

Cập nhật ngày 02/01/2027, Asia/Saigon.

## Trạng thái hiện tại — 02/01/2027

### Angular · Áp dụng Danh sách sản phẩm cho `sd-table`

- Nhánh `docs/angular-product-list-mobile` tách từ `dev` tại `3285746`. Nên đọc cùng [PR #37](https://github.com/sdcorejs/sdcorejs-blueprint/pull/37) và đưa #37 vào trước để liên kết mở đủ tám quy tắc. Trên `3285746`, cùng liên kết mở sáu quy tắc.
- **Đồng bộ Markdown ↔ UI**. [Hướng dẫn Angular](angular/ui-patterns.md#thẻ-sản-phẩm-trên-mobile) và `#/bp-list/buoc-6` minh họa cột mã và thẻ riêng trong một bảng. Bước 7 ghi rõ việc ứng dụng phải xử lý với Core 22.3.15. `#/bp-services/buoc-3` dùng lại callback từ cùng block TypeScript. Build lấy đường dẫn đến quy tắc từ `uiPatterns` trong `site/page-map.json`.
- **Phạm vi**. Mẫu tắt bộ lọc chính xác của cột trạng thái vì API Product chỉ nhận `CONTAIN` và `active` khớp cả `inactive`. Không đổi API, consumer, mockup hoặc quy tắc chung. Mẫu chưa triển khai toàn bộ luồng khôi phục ngữ cảnh, chọn nhiều và xử lý lỗi.
- **Theo dõi ở Core**. [#262](https://github.com/sdcorejs/sdcorejs-angular/issues/262) về vùng chứa và bản nháp, [#263](https://github.com/sdcorejs/sdcorejs-angular/issues/263) về trang, sắp xếp và lỗi tải, [#264](https://github.com/sdcorejs/sdcorejs-angular/issues/264) về chip, tổng kết quả và focus, [#265](https://github.com/sdcorejs/sdcorejs-angular/issues/265) về phạm vi chọn nhiều.
- **Kiểm tra Angular**. Foundation đạt. Trích TS và HTML từ Markdown để biên dịch AOT trong bản sao consumer dùng Core 22.3.15 và API giả lập. Trên Chromium ở 1280, 390 và 320 px, đã kiểm tra cùng đích liên kết, quyền xem và tạo độc lập, hai mã dài 64 ký tự khác đuôi, trạng thái bằng chữ và giữ truy vấn khi đổi giao diện. Chưa thử trên máy thật, với bộ gõ tiếng Việt thật, trình đọc màn hình hoặc API thật.
- **Kiểm tra site**. Node 24.22.3, rà List và Services trước khi chấp nhận dấu đồng bộ. Trên nhánh riêng, `check:sync`, 29 unit test và build đạt. Bản sao ghép tạm với #37 tại `c7aa32d` đạt `check:sync`, 31 unit test, build và 24 ca Playwright liên quan đến hai trang Angular và UI Patterns. Xem kết quả Playwright toàn site trong mô tả PR của nhánh.

### UI Patterns · Danh sách sản phẩm

- Nhánh `dev` bắt đầu từ `main` tại `88269e8` sau PR #35. Mở `#/ui-patterns/product-list` để review hai giao diện độc lập, `/rules` để thử quy tắc và `/implementation/nextjs/shadcn-ui/mobile` để xem ví dụ theo thiết bị. Pages vẫn triển khai từ `main`.
- **Đồng bộ Markdown ↔ UI**. [Cấu trúc](ui-patterns/README.md) và [sáu quy tắc](ui-patterns/patterns/product-list.md) nằm ngoài các thư mục framework. Mục `uiPatterns` trong `site/page-map.json` nối mã quy tắc với vai trò, thư viện và block ví dụ. Next.js sử dụng lại các block React và cung cấp ItemLink riêng. Bộ đọc dùng chung cho build và check:sync. Trong trang, Nguồn Markdown hiển thị các file tại thời điểm build.
- **Phạm vi**. Trang demo dùng HTML và dữ liệu trong bộ nhớ. Các đoạn Angular và TSX chỉ minh họa, chưa chạy với thư viện thật. Không đổi hợp đồng Product, các consumer hay quy ước của Core. Đề xuất cấu hình góc nút được theo dõi riêng ở [sdcorejs-angular#252](https://github.com/sdcorejs/sdcorejs-angular/issues/252).
- **Kiểm tra**. Đã chạy check:sync, build, 29 unit test, kiểm tra cú pháp 12 block và mở 16 tổ hợp triển khai trên Chromium. Đã thử thêm host và design system bằng dữ liệu kiểm thử, giữ nguyên bộ quy tắc. Sáu ca Playwright mới đạt trên desktop và mobile. Bộ cũ đạt 153 ca lần đầu, 10 ca bỏ qua theo cấu hình. Ba ca Explorer hết giờ khi chạy song song (bàn phím, tràn ngang 960 px và 390 px) đều đạt khi chạy lại với một worker và cùng giới hạn thời gian.
- **Còn mở**. Chờ review UX, nhất là ưu tiên thông tin, cách mở bộ lọc, vùng thao tác trên mobile và khả năng tra cứu từ quy tắc tới component. Chưa chốt cách chọn giao diện ở runtime.

## Nhật ký — 29/12/2026

[PR #29](https://github.com/sdcorejs/sdcorejs-blueprint/pull/29) đã vào `main` tại [5c60827](https://github.com/sdcorejs/sdcorejs-blueprint/commit/5c6082727887a14bf2c7a6c968dbc5ac0918597c). [#28](https://github.com/sdcorejs/sdcorejs-blueprint/issues/28#issuecomment-8155915322) lưu kết quả đối chiếu bản phát hành trên hai host.

### Vị trí hành động chính · [#34](https://github.com/sdcorejs/sdcorejs-blueprint/issues/34)

- Rà soát từ [4e3bb2b](https://github.com/sdcorejs/sdcorejs-blueprint/commit/4e3bb2be17f3604af1bd564f77c2dbaf78684f00) sau #31 và #33. Giữ nguyên bốn màn Product của Angular, bộ khóa Core 22.3.15 và cấu hình stable.
- Căn cuối nhóm trong Sales Angular và Next.js. Đặt Trả lại đơn trước Duyệt đơn. Trên SPA và Next.js, căn phải liên kết tạo và cập nhật, giữ Lưu sau Bỏ bản nháp. Chi tiết Next.js đặt Yêu thích trước Cập nhật. Giữ nguyên handler và quyền.
- **Đồng bộ Markdown ↔ UI** gồm các mẫu header và footer trong `angular/ui-patterns.md` cùng các trang `bp-list`, `bp-detail`, `bp-drawer`. Sales và Product đồng bộ với `bp-order`, `react-order`, `react-state`, `react-spa` và `next-rendering`. Ảnh minh họa Signals từ portal-template được gắn nhãn ảnh cũ. Xem `angular/conventions/signals.md` và `bp-signals`. Đã tạo lại bản đồ site. Kiểm thử trình duyệt biên dịch hai nhóm nút từ Markdown trong host riêng, chỉ kiểm bố cục của fragment.
- Trước sửa, hai mẫu Core bị sai bố cục ở 320 px. Các kiểm tra mới cũng phát hiện lỗi trên cả hai host React và hai chiều tích hợp Sales. Sau sửa trên Windows x64, Node 24.19.0, Chromium, đạt 20 test Angular, 105 E2E, 11 test React, 7 E2E SPA, 4 test API Next.js, 39 E2E Next.js, 42 test NestJS và 24 E2E tích hợp. Site đạt 25 test và 154 E2E trước khi bổ sung hai ca chú thích ảnh Signals. Hai ca mới thất bại trước khi gắn nhãn và đạt sau khi gắn nhãn. Mỗi lượt chạy đầy đủ bỏ qua 10 ca theo cấu hình. Xem ảnh, CI theo SHA và giới hạn kiểm thử ở [#34](https://github.com/sdcorejs/sdcorejs-blueprint/issues/34). PR riêng chờ review.

### Nâng baseline lên Core 22.3.15 trong [#30](https://github.com/sdcorejs/sdcorejs-blueprint/issues/30)

- Khóa `@sdcorejs/angular@22.3.15` từ npm cùng Angular 22.1.6. Bỏ workflow và script thử tarball của Core #239. Giữ initializer của host, các test hợp đồng theo phiên bản và [cách chạy stable độc lập](validation/angular-consumer/README.md#kiểm-tra-tương-thích-angular).
- Mẫu bảng dùng `filter.search`. Điều hướng nội bộ mở hộp thoại trong trang. Kiểm URL và lịch sử sau khi chọn. Reload và đóng tab vẫn kiểm `beforeunload` của trình duyệt.
- **Đồng bộ Markdown ↔ UI** gồm `angular/ui-patterns.md` → `bp-list`, `bp-create-update`, `angular/project-structure/services.md` → `bp-services` và `angular/project-structure/testing.md` → `bp-testing`. Đã cập nhật `site/page-map.json`.
- Đã cài sạch với peer và engine nghiêm ngặt trên Windows x64, Node 24.19.0 và npm 11.20.0. Đạt 29 test ma trận, bundle và hợp đồng, 16 test Angular. Xem kết quả đầy đủ, phiên bản stable, CI và ảnh theo SHA ở [#30](https://github.com/sdcorejs/sdcorejs-blueprint/issues/30). Dùng PR riêng để review thay đổi bộ khóa.

### Kiểm chứng #23 và #24 trong PR #26

- [#23](https://github.com/sdcorejs/sdcorejs-blueprint/issues/23) giữ nguyên hợp đồng HTTP. Sau PUT 412, GET đối chiếu hoặc GET thử lại trả 409 đều giữ nháp, khóa Lưu và hướng dẫn sao chép rồi tải lại trang. Lỗi mạng và 503 cho phép thử lại riêng GET. Trên bộ khóa, hai test component và hai test Angular E2E mới đã tái hiện lỗi, cả bốn trường hợp đổi phiên qua NestJS và PostgreSQL cũng vậy. Sau sửa, unit 16/16, nhóm Angular tập trung 7/7 và Product 101 qua PostgreSQL 12/12 trên Chromium desktop và Pixel 7 giả lập.
- [#24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24) giữ bộ khóa, thêm job stable trong bản sao có lock riêng. [Cách chạy](validation/angular-consumer/README.md#kiểm-tra-tương-thích-angular) gồm cách đối chứng host mặc định. Trước sửa, mở lạnh với danh sách mock đạt 2/2 trên baseline, trượt 2/2 trên stable vì nút phân trang mất tên. Builder mới sinh `browser-stats.json` và script cũ tìm `stats.json`. Bộ thử registry và stats sau sửa đạt 20/20. Chờ khởi tạo trong host chỉ kiểm chứng tích hợp, không kết luận thay cho [Core #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239).
- Windows x64, Node 24.19.0, npm 11.20.0. Xem từng ticket để lấy SHA kiểm cuối, kết quả CI, ảnh, log, giới hạn và lần thử tarball riêng nếu có. Không dùng kết quả thăm dò làm kết quả của SHA cuối.
- **Đồng bộ Markdown ↔ UI** gồm `angular/project-structure/services.md` → `bp-services`, `nestjs/product.md` → `nest-product` và `angular/project-structure/testing.md` → `bp-testing`. Đã kiểm tra checklist, cập nhật `site/page-map.json` và chạy `check:sync` đạt. Không đổi block sinh code, React dùng chung, preflight NestJS hoặc chính sách sinh dự án.

### Đã vào main từ 24/12 đến 27/12

| PR | Nội dung | Merge |
| --- | --- | --- |
| [#16](https://github.com/sdcorejs/sdcorejs-blueprint/pull/16) | Trình bày lại trang chủ, Explorer và trang bài đọc của site | `a63aeea` |
| [#17](https://github.com/sdcorejs/sdcorejs-blueprint/pull/17) | Sửa năm lỗi tái hiện khi review: bản nháp Next.js, đơn Sales bị kẹt, log lỗi 500 của NestJS, ESLint Angular, `routerLink` trên `sd-button` | `9f5a30a` |
| [#18](https://github.com/sdcorejs/sdcorejs-blueprint/pull/18) | NestJS: health check, mã `BUSY`, `hasMore` cho danh mục Sales, dọn khóa tạo sản phẩm | `c5ab260` |
| [#19](https://github.com/sdcorejs/sdcorejs-blueprint/pull/19) | Form Product Angular báo “chưa xác nhận” khi chưa rõ kết quả lưu, sửa hai lỗi của bộ kiểm chứng | `52f74c8` |
| [#20](https://github.com/sdcorejs/sdcorejs-blueprint/pull/20) | Form tạo Product phân biệt ba nguyên nhân 409 | `0717563` |
| [#22](https://github.com/sdcorejs/sdcorejs-blueprint/pull/22) | Form sửa Product tách 409 khỏi 412 | `b78ae14` |
| [#26](https://github.com/sdcorejs/sdcorejs-blueprint/pull/26) | Form sửa Product phục hồi khi GET đối chiếu trả 409, thêm job kiểm bộ Angular stable | `fb4acb5` |

Sáu PR đầu đạt đủ 8 kiểm tra CI trước khi merge. PR #26 đạt đủ 9, thêm job `stable`. CI chạy trên Linux với Node 24, gồm image NestJS và bộ liên ứng dụng. Vì vậy các dòng “chưa chạy Node 24, Linux, image” trong nhật ký của các PR này đã được CI xác nhận.

### Header danh sách Product · [#32](https://github.com/sdcorejs/sdcorejs-blueprint/issues/32) · 29/12/2026

- [Template](validation/angular-consumer/src/modules/mdm/features/product/pages/list/list.component.html) đặt “Tài liệu module” trước “Tạo mới” theo [quy ước header](angular/ui-patterns.md#header-có-nhiều-action-và-menu). Dùng `justify-content-end` để căn phải cả khi các liên kết xuống dòng. Giữ quyền tạo và đường dẫn riêng từng module.
- [Playwright](validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/responsive.e2e-spec.ts) kiểm vị trí thực tế, Tab, Enter, đường dẫn Alpha/Beta và quyền chỉ xem trên Chromium desktop và Pixel 7 giả lập. Trên Core 22.3.1, trước sửa 4 ca vị trí thất bại và 2 ca chỉ xem đạt. Sau sửa cả 6 ca đạt. Đã kiểm thêm ảnh từ 320 đến 1440 px với API Product giả lập.
- **Đồng bộ Markdown ↔ UI**. Quy tắc ở `angular/ui-patterns.md` và trang `bp-list` đã khớp. Chỉ sửa consumer kiểm chứng. Giữ nguyên bộ khóa, stable và workflow. Xem ảnh, kết quả CI theo SHA và giới hạn kiểm thử ở [#32](https://github.com/sdcorejs/sdcorejs-blueprint/issues/32).

### Quyết định đang có hiệu lực

- **Kết quả lưu chưa rõ:** hết thời gian chờ, mất kết nối và 5xx đều coi là chưa xác nhận. Giữ bản nháp, không tự gửi lại. Người dùng gửi lại với cùng khóa tạo hoặc cùng phiên bản.
- **409 khi tạo Product:** hợp đồng công bố ba `code` là `INTENT`, `CODE`, `STALE_VIEW`. Client không rẽ nhánh theo mã khác, gồm cả `BUSY`.
- **409 và 412 khi sửa Product:** 409 mời sao chép nội dung cần giữ rồi tải lại trang. Khi PUT trả 412, form khóa lưu và mời đối chiếu với phiên bản mới. Nếu GET đối chiếu trả 409, form vẫn khóa lưu, dừng thử lại và mời sao chép rồi tải lại trang.
- **NestJS:** chỉ `/health/live` và `/health/ready` không cần phiên. Khóa tạo sản phẩm giữ 30 ngày, dọn bằng `node dist/main.js prune`. Dự án phải đối chiếu thời hạn này với thời gian sống tối đa của phiên.
- **Phát hành API:** chạy migration `sales-reject.ts` trước khi phát hành bản API có lệnh `reject`.
- **Job `stable`:** mỗi lượt chọn phiên bản Angular và Core tương thích mới nhất trên npm. Job có thể đỏ dù code ở đây không đổi. Khi đó đọc phiên bản đã chọn trong log trước khi sửa code. Job này không bắt buộc để merge.
- **ESLint Angular:** cấu hình chuẩn là `eslint.blueprint.mjs` trong `angular/conventions/eslint.md`. Mẫu trong Markdown phải sạch với chính cấu hình này.

### Việc còn mở

Đã có issue:

| Issue | Vấn đề | Bắt đầu từ |
| --- | --- | --- |
| [#21](https://github.com/sdcorejs/sdcorejs-blueprint/issues/21) | Đánh giá độc lập kết luận: dùng Blueprint để tham chiếu và thí điểm, chưa bắt buộc cho mọi dự án. Issue còn mở để theo dõi các ticket liên quan. | Bình luận đánh giá sau PR #22 |

Ticket ở repo khác: [sdcorejs-angular#239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) và sdcorejs-agent [#160](https://github.com/sdcorejs/sdcorejs-agent/issues/160), [#161](https://github.com/sdcorejs/sdcorejs-agent/issues/161), [#162](https://github.com/sdcorejs/sdcorejs-agent/issues/162), [#163](https://github.com/sdcorejs/sdcorejs-agent/issues/163).

Chưa có issue:

- **Gửi lại sau khi lần sửa đầu đã ghi:** API trả 412 và form báo “Sản phẩm đã thay đổi”, dù bản mới chính là nội dung vừa lưu. Dữ liệu không mất.
- **Bài Next.js `a previous version draft is compared explicitly within the same record`:** có thể trượt khi trang danh sách chậm khoảng 2,5 giây, vì vượt 5 giây chờ của `expect`.
- **Hết thời gian chờ của pool:** API nhận biết theo thông báo của `pg` vì lỗi này không có mã. Chạy lại bài cạn pool khi nâng `pg`.
- **Trang đơn hàng Angular:** `angular/order-editor.md` còn dùng `fetch` trực tiếp, chưa qua service và interceptor.
- **Mẫu route Angular:** block trong `routes.md` chưa chạy cùng `SdPermissionGuard`. `validation/angular-consumer` đã dùng guard thật nhưng bằng route viết riêng.
- **Tài liệu:** năm quy ước Angular (accessibility, eslint, naming, permission, signals) còn ở trạng thái bản nháp. React chưa có tài liệu ESLint và CSP.

Maintainer chưa xác nhận:

- Lệnh `reject` của Sales chưa có trường lý do.
- Hàm chỉ dựng địa chỉ có hậu tố `Url` hoặc `Path`.
- Rule ESLint Angular mới ở mức `warn`.

### Cách tiếp tục

1. Tách nhánh mới từ `main`. Đọc `AGENTS.md`, mục này và tài liệu của phần sắp sửa.
2. Dùng Node 24. NestJS yêu cầu `>=24 <25`, nên trên Node 26 hai bài `preflight` luôn trượt. `check:image` cần Docker.
3. Sửa code mẫu ở block Markdown, không sửa bản trích trong `generated/`. Cập nhật trang site trong cùng PR. Chỉ chạy `sync:accept` sau khi đã đối chiếu nội dung.
4. Chạy các lệnh trong mục “Kiểm tra trước khi commit” của `AGENTS.md` theo phần đã đổi.
5. Mở PR vào `main`. Nhánh này bắt buộc `foundation`, `consumer` và `site`. Nên chờ mọi kiểm tra đã chạy đều đạt, tối đa 9, rồi mới tạo merge commit. Merge vào `main` sẽ tự triển khai site.

Khi máy tải cao, PostgreSQL tạm có thể khởi động quá 45 giây. Chạy lại riêng hoặc nới bằng `--timeout` trên dòng lệnh, không đổi cấu hình trong repo. Hai lượt Playwright chạy cùng lúc phải khác cổng và khác thư mục kết quả.

### Nhánh

Các nhánh sau đã xóa sau khi merge, vì mọi commit đều nằm trong `main`. Khi cần, dựng lại bằng `git branch <tên> <commit>`:

| Nhánh | Commit cuối |
| --- | --- |
| `feat/site-presentation` | `8668965` |
| `fix/blueprint-review` | `dcb1ea6` |
| `claude/eloquent-jang-0151b4` | `2a6666e` |
| `claude/objective-tharp-299ff2` | `116a925` |
| `claude/brave-hermann-688b23` | `c30597f` |
| `fix/save-outcome-and-test-flakes` | `d161067` |
| `claude/angry-panini-897736` | `b3180d7` |
| `codex/blueprint-23-24` | `6f57a67` |
| `docs/minimal-runtime` | `56de52a` |
| `feat/blueprint-production-patterns` | `451c324` |
| `feat/nestjs-blueprint` | `1133b18` |
| `feat/nestjs-migration-1.4.1` | `9792552` |
| `feat/react-nextjs-blueprint` | `b8b177f` |

Giữ các nhánh `evidence/…`. Chúng chứa log, ảnh và file mà issue, PR hoặc workflow ứng viên dẫn tới, không có trong `main`.

## Form sửa Product tách 409 khỏi 412 — 25/12/2026

PR #22, nhánh `claude/angry-panini-897736`, tách từ `main` tại `0717563` (sau khi merge PR #20).

- **Lỗi:** form sửa trong `validation/angular-consumer` xử lý 409 như 412. Khi phiên đổi, API trả 409 nhưng bản ghi không có phiên bản mới, nên form đọc lại rồi báo “Chưa tải được phiên bản mới” và khóa nút Lưu. Người dùng không biết cần tải lại trang.
- **Sửa:** chỉ 412 mới khóa lưu và mời đối chiếu. Mọi 409 khi sửa hiện một câu mời sao chép nội dung cần giữ rồi tải lại trang, qua `updateErrorMessage` trong `features/product/save-error.ts`. Form không đọc lại bản ghi và giữ bản nháp.
- **Không công bố thêm `code`:** khi sửa, 409 chỉ có thể do phiên đã đổi hoặc mã gửi lên khác mã đã lưu. Cả hai có cùng cách phục hồi nên form không cần phân biệt. API không đổi.
- **Quy tắc:** `angular/project-structure/services.md` và `nestjs/product.md`, cùng hai trang `bp-services`, `nest-product`. Không đổi block code.
- **Bài mới:** 3 ca trong `save-outcome.e2e-spec.ts`, một bài trong `test/product.test.mjs` và một bài liên ứng dụng trong `e2e/product.spec.mjs` của `validation/nestjs-consumer`. Không đổi assertion cũ.

### Kiểm tra đã chạy

Chạy trên Windows, Node 26.13.0, máy đang tải 100% CPU. Các phần của `check` được chạy riêng, một số phần chạy song song.

- Bài mới trên bản build cũ của form: cả 3 ca trượt vì hiện “Chưa tải được phiên bản mới”.
- Angular: kiểm kiểu E2E, unit 14/14, build AOT và kiểm bundle đạt. E2E 85/85, gồm 3 ca mới.
- NestJS: build, lint, `product` 11/11 đạt. `api`, `architecture`, `inventory`, `operations` đạt. `preflight` trượt hai bài chỉ vì `NODE_VERSION`, do máy dùng Node 26.
- Liên ứng dụng: 11/11 trong một lượt, gồm bài mới. Chạy với `--timeout=240000` trên dòng lệnh vì PostgreSQL tạm khởi động chậm khi máy quá tải, không đổi cấu hình. Dùng lại bản build Next.js của lần trước vì block code React và Next.js không đổi.
- Site: `check:sync` PASS với 53 trang, 33 thư mục, 46 Markdown và 109 block example. Unit 25/25. Build PASS. E2E: 154 đạt, 10 bỏ qua.

Chưa chạy: Node 24, Linux và E2E riêng của Next.js.

## Form tạo Product phân biệt ba nguyên nhân 409 — 25/12/2026

PR #20, nhánh `claude/angry-panini-897736`, tách từ `main` tại `52f74c8`.

- **Lỗi:** form tạo trong `validation/angular-consumer` báo “Lần tạo trước đã ghi dữ liệu khác” cho mọi lỗi 409. Câu này chỉ đúng với `INTENT`. Với `CODE` (trùng mã hoặc mã bắt đầu bằng `AUTO-`) và `STALE_VIEW` (phiên đã đổi) thì sai. Đã tái hiện qua gateway, NestJS và PostgreSQL trước khi sửa.
- **Quyết định của người dùng:** công bố `code` là một phần hợp đồng, thay vì dùng một câu chung cho cả ba nguyên nhân. Chỉ công bố ba mã khi tạo sản phẩm. Client không rẽ nhánh theo các mã khác, gồm cả `BUSY`.
- **Sửa:** `createErrorMessage` trong `features/product/save-error.ts` chọn câu theo `code`. Thiếu `code` hoặc gặp mã lạ thì dùng câu chung. API NestJS, Next.js và SPA không đổi. Next.js chỉ gửi tên nên không gặp `CODE`, và Server Action đã so phiên trước khi gọi API.
- **Quy tắc:** `nestjs/http.md`, `nestjs/product.md` và `angular/project-structure/services.md`, cùng ba trang `nest-http`, `nest-product`, `bp-services`. Không đổi block code.
- **Bài mới:** 7 ca trong `save-outcome.e2e-spec.ts`, một bài trong `test/product.test.mjs` và một bài liên ứng dụng trong `e2e/product.spec.mjs` của `validation/nestjs-consumer`. API giả của Angular nay trả `code` là `INTENT` như API thật. Không đổi assertion cũ.

### Kiểm tra đã chạy

Chạy trên Windows, Node 26.13.0, máy tải cao do các phiên khác. Không nới thời gian chờ, trừ lượt liên ứng dụng ghi bên dưới. Các phần của `check` được chạy riêng.

- Bài mới trên bản build cũ của form: 7 ca trượt vì hiện sai câu, ca `INTENT` có sẵn vẫn đạt.
- Angular: kiểm kiểu E2E, unit 14/14 và build AOT đạt. E2E 82/82, gồm 7 ca mới.
- NestJS: build, lint, `product` 10/10. Các tệp `api`, `architecture`, `inventory`, `operations` đạt. `preflight` trượt hai bài chỉ vì `NODE_VERSION`, do máy dùng Node 26.
- Liên ứng dụng: build Next.js đạt. Hai lượt đầu không ca nào chạy được vì PostgreSQL tạm khởi động quá 45 giây của `beforeAll`. Chạy với `--timeout=240000` trên dòng lệnh, không đổi cấu hình: `product` đạt 4/4 gồm bài mới, `order` hỏng lúc kết nối PostgreSQL rồi đạt 6/6 khi chạy lại riêng.
- Site: `check:sync` PASS với 53 trang, 33 thư mục, 46 Markdown và 109 block example. Unit 25/25. Build PASS. E2E: 152 đạt, 10 bỏ qua, 2 trượt do môi trường chạy (máy ngủ giữa ca, và hai lượt Playwright dùng chung `test-results`). Chạy lại riêng: ca thứ nhất đạt, ca thứ hai đạt 10/10 lượt.

Chưa chạy: Node 24, Linux và E2E riêng của Next.js.

### Còn mở

- Form sửa coi 409 như 412. Đã sửa ở PR #22. Trường hợp GET đối chiếu trả 409 còn mở ở issue #23.

## Form Product Angular báo đúng khi chưa rõ kết quả lưu — 25/12/2026

PR #19, nhánh `claude/brave-hermann-688b23`, tách từ `main` tại `9f5a30a`.

- **Lỗi:** form tạo và form sửa trong `validation/angular-consumer` báo “Không thể lưu” cho mọi lỗi, kể cả khi server đã ghi xong mà phản hồi bị mất. Khi server không trả lời, form bị khóa và không báo gì.
- **Sửa:** hết thời gian chờ, mất kết nối và 5xx báo “Chưa xác nhận được kết quả lưu”, giữ bản nháp và không tự gửi lại. Thông báo cho 4xx giữ nguyên, gồm cả 409 và 412. Request lưu có giới hạn chờ 10 giây như thao tác xóa. Cách phân loại nằm ở `features/product/save-error.ts`, dùng chung cho hai trang.
- **Quy tắc:** bổ sung vào `angular/project-structure/services.md` (mục “Feature API service” và “Nghiệm thu”) và trang `bp-services`. Không đổi block code.
- **Assertion đã đổi:** ba chỗ chờ “Không thể lưu” (hai ở `form.e2e-spec.ts`, một ở `unsaved-changes.e2e-spec.ts`) chạy với 503 và 504 nên trái với quy tắc. Người dùng đã đồng ý đổi sang “Chưa xác nhận”. Các ca 4xx mới giữ kiểm tra “Không thể lưu”.
- **Bài mới:** `save-outcome.e2e-spec.ts` có 17 ca trên cả hai form. Lần gửi lại phải dùng cùng `Idempotency-Key` hoặc `If-Match`, cùng nội dung và không ghi lần thứ hai.

### Kiểm tra đã chạy

Chạy trên Windows, Node 26.13.0, máy đang tải 100% CPU. Không nới thời gian chờ.

- Bài mới trên bản build cũ: 9 ca chưa rõ kết quả trượt, 8 ca 4xx đạt.
- `npm --prefix validation/angular-consumer run check` lượt đầu trượt 2 trong 75 ca E2E: `save-lifecycle` (tạo, rời trang) hết 5 giây chờ danh sách và `responsive` trên mobile hết 30 giây. Chạy lặp riêng hai bài này 24 lượt trên cùng bản build đều đạt. Lượt đầy đủ thứ hai đạt: kiểm kiểu E2E, unit 14/14, build AOT và E2E 75/75.
- Site: `check:sync` PASS với 53 trang, 32 thư mục, 46 Markdown và 105 block example. Unit 25/25. Build PASS.

Chưa chạy: E2E của site và bộ liên ứng dụng NestJS với hai frontend. Xem CI của bản gộp.

### Còn mở

- Khi lần sửa đầu đã ghi xong, lần gửi lại nhận 412 và form báo “Sản phẩm đã thay đổi”, dù bản mới chính là nội dung vừa lưu. Dữ liệu không mất.
- Form tạo báo “Lần tạo trước đã ghi dữ liệu khác” cho mọi lỗi 409. NestJS cũng trả 409 khi trùng mã sản phẩm hoặc phiên cũ, nên câu này có thể sai. Đã sửa ở PR #20.

## Hai lỗi của bộ kiểm chứng — 25/12/2026

PR #19, nhánh `claude/objective-tharp-299ff2`, tách từ `main` tại `9f5a30a`. Chỉ sửa bộ kiểm, không đổi sản phẩm hay quy tắc.

- **Bài Next.js `ambiguous create is replayed once across navigation`** (`validation/nextjs-consumer/e2e/product.spec.mjs`): bài bấm chữ “Tạo sản phẩm” ngay sau khi bấm liên kết `Sản phẩm`. Khi danh sách tải chậm, cú bấm rơi vào tiêu đề của trang tạo đang mở. Nay bài chờ địa chỉ trang danh sách rồi bấm theo role `link`. Giữ nguyên tên và mọi assertion. Các bài khác trong tệp không có kiểu bấm này.
- **Dừng PostgreSQL nhúng trên Windows** (`validation/nestjs-consumer/test/fixture.mjs`): `embedded-postgres` chạy `taskkill /t`, tiến trình con chết trước và postmaster sinh lại tiến trình mới. Tiến trình mới giữ thư mục tạm và stderr, gây `EBUSY` và làm Node không thoát. Hàm `stop` ở cuối tệp chỉ dừng postmaster, chờ `close` (mọi tiến trình con đã nhả stderr) rồi xóa thư mục, có thử lại. Hệ điều hành khác vẫn gọi `postgres.stop()`. Hàm dùng hai trường nội bộ `process` và `options` của `embedded-postgres`, nên kiểm lại khi nâng phiên bản.

### Kiểm tra đã chạy

Chạy trên Windows, Node 26.13.0, PostgreSQL nhúng.

- Next.js, làm chậm 2,5 giây request danh sách có `_rsc`: bản cũ trượt đúng như mô tả, bản sửa đạt 3/3. Làm chậm mọi request `_rsc` dưới `/mdm/product` cũng đạt 3/3. E2E đầy đủ, không làm chậm: 38/38.
- NestJS, chạy `node --test` cho từng tệp, ba tệp `api`, `product`, `operations` song song. Fixture cũ: 5/6 lượt trượt vì `EBUSY` hoặc treo, dù các bài đều đạt. Fixture mới: 12/12 lượt dừng sạch, không sót thư mục tạm hay `postgres.exe`, 11/12 lượt thoát mã 0. Lượt còn lại là `api` nhận HTTP 500 khi tám việc chạy cùng lúc, đúng hiện tượng quá tải đã ghi ở mục 24/12. Hai vòng cuối thoát mã 0 cả 6/6.
- `architecture` 2/2 và `inventory` 2/2, thoát mã 0. Build và lint NestJS PASS.
- Site: `check:sync` PASS với 53 trang, 32 thư mục, 46 Markdown và 105 block example.

Chưa đạt hoặc chưa chạy:

- `preflight` trượt hai bài vì máy dùng Node 26.
- Khi danh sách bị làm chậm 2,5 giây, bài `a previous version draft is compared explicitly within the same record` vượt thời gian chờ 5 giây của `expect`, vì chuyển trang gồm hai request nối tiếp. Bài đạt khi nới lên 15 giây. Chưa sửa.
- Chưa chạy Node 24, Linux và E2E NestJS với hai frontend. CI là nơi xác nhận.

## Bốn điểm còn thiếu của NestJS — 25/12/2026

PR #18, nhánh `claude/eloquent-jang-0151b4`, tách từ `main` tại `9f5a30a`. Bốn điểm đã tái hiện trên `main` trước khi sửa, phương án do người dùng duyệt.

- **Kiểm tra sức khỏe** (`nestjs/operations.md`, `nestjs/identity.md`): `/health/live` không chạm cơ sở dữ liệu. `/health/ready` kiểm kết nối và danh sách migration, trả 503 với mã `NOT_READY`. Hai endpoint này là ngoại lệ duy nhất không cần phiên, đánh dấu bằng `@Public()`. Không dùng `showMigrations()` của TypeORM vì hàm này tạo bảng khi thiếu.
- **Hết thời gian chờ** (`nestjs/http.md`): không lấy được kết nối, hết thời gian chờ khóa hoặc deadlock trả 503 với mã `BUSY` và `Retry-After: 3`. Mất kết nối giữa chừng và `statement_timeout` vẫn trả 500. Hai giao diện không đổi cách xử lý, vẫn coi 503 là chưa xác nhận và không tự gửi lại.
- **Danh mục Sales** (`nestjs/persistence.md`, `nestjs/sales.md`, `react/project-structure/order-editor.md`, `react/nextjs/sales.md`, `angular/order-editor.md`): trả `hasMore`, form báo tại ô chọn. `GET /sales/directory?order=<uuid>` luôn kèm khách hàng và mặt hàng của đơn. Trước đó, đơn có mặt hàng bị đẩy khỏi 500 dòng không duyệt được từ giao diện. Gateway Angular và API SQLite đổi theo.
- **Khóa tạo sản phẩm** (`nestjs/product-data.md`): migration `product-receipt-age.ts` thêm `created_at` và chỉ mục, bản API trước vẫn ghi được. Lệnh `node dist/main.js prune` xóa theo lô khóa cũ hơn 30 ngày.

Site: thêm bước ở cuối năm trang `nest-operations`, `nest-http`, `nest-persistence`, `nest-product-data`, `nest-identity` để địa chỉ các bước cũ không đổi. Thêm thư mục `infrastructure/health/` vào sơ đồ. Sửa `range` của `modules/` và `product/` trên sơ đồ, vốn đã lệch ba dòng từ trước.

### Kiểm tra đã chạy

Chạy trên Windows, Node 26.13.0, PostgreSQL nhúng. Máy tải 85–100% CPU do phiên khác.

- Site: `check:sync` PASS với 53 trang, 33 thư mục, 46 Markdown và 109 block example. Unit 25/25. Build PASS. Playwright 154 ca đạt, 10 ca bỏ qua theo viewport, nới thời gian chờ bằng tham số dòng lệnh.
- NestJS: build và lint PASS. Chạy cả bộ 38/40. Hai bài `preflight` trượt vì máy dùng Node 26. Với hai frontend: 9/9, gồm hai ca mới cho đơn có mặt hàng ngoài giới hạn.
- API dùng chung 4/4. React foundation 11/11. Next.js build PASS, E2E 37/38. SPA build PASS, E2E 6/6.
- Angular: foundation PASS. Kiểm kiểu E2E PASS. Unit 14/14. Build AOT PASS. E2E 58/58.
- Bài mới về khóa kho, cạn pool, danh mục NestJS, danh mục SQLite và thông báo trên form đều trượt trên bản cũ. Bài health và dọn khóa chưa chạy trên bản cũ. Bản cũ trả 404 cho `/health` và không có cột `created_at`.
- Đoạn kiểm readiness trong `check-image.sh` đã chạy với API cục bộ. Tài khoản chỉ có quyền đọc bảng `migrations` vẫn nhận 200.

Chưa đạt hoặc chưa chạy:

- `npm run check` của NestJS chưa thoát mã 0 trên máy này. Ngoài `preflight`, `embedded-postgres` dừng PostgreSQL bằng `taskkill /t`, PostgreSQL kịp sinh lại tiến trình con và giữ thư mục tạm (`EBUSY`), có lúc làm Node không thoát. Kết quả cả bộ và E2E hai frontend ở trên dùng một preload tạm ngoài repo: chỉ dừng tiến trình chính, thử lại khi xóa thư mục và bỏ `fsync`. Lượt E2E 9/9 còn dùng cấu hình Playwright tạm ngoài repo với thời gian chờ dài hơn, cùng bài và cùng assertion. Với cấu hình của repo, lượt gần nhất không có preload đạt 7/9, hai ca trượt vì `EBUSY` ở bước dọn. Lượt có preload đạt 6 ca rồi hết 45 giây khi khởi động PostgreSQL. Đã sửa trong mục “Hai lỗi của bộ kiểm chứng”.
- Ca Next.js `ambiguous create is replayed once across navigation` trượt khi trang danh sách tải chậm. Bài kiểm bấm chữ “Tạo sản phẩm” khi còn ở trang cũ, trùng với tiêu đề trang. Làm chậm phản hồi danh sách 2,5 giây thì `main` cũng trượt giống hệt. Dữ liệu vẫn chỉ ghi một lần. Đã sửa trong mục “Hai lỗi của bộ kiểm chứng”.
- `check:image` chưa chạy vì máy không có Docker. Node 24 và image chờ CI.

### Còn mở

- Mẫu nhận biết hết thời gian chờ của pool theo thông báo của `pg`, vì lỗi này không có mã. Chạy lại bài cạn pool khi nâng `pg`.
- Thời hạn 30 ngày là mặc định của mẫu. Dự án phải đối chiếu với thời gian sống tối đa của phiên.
- Form Product Angular từng báo “Không thể lưu” cho mọi lỗi 5xx. Đã sửa trong mục “Form Product Angular báo đúng khi chưa rõ kết quả lưu”.

## Sửa lỗi Blueprint sau review — 24/12/2026

PR #17, nhánh `fix/blueprint-review`, xếp chồng trên PR #16.

Năm lỗi đã tái hiện khi review:

- **Next.js, phiên và bản nháp** (`react/nextjs/caching.md`): `PrivateView` kiểm phiên ở nền khi mount hoặc trở lại tab, giữ form và focus. Chỉ ẩn vùng riêng khi quay lại bằng history, khôi phục trang hoặc nhận thông báo đổi phiên. Thử lại bằng cách gọi lại API, không tải lại trang.
- **Sales, đơn bị kẹt khi giá đổi** (`nestjs/sales.md`, `react/project-structure/order-editor.md`, `angular/order-editor.md`): thêm lệnh `reject`. Người duyệt trả đơn về nháp, không kiểm lại giá và tồn, có ghi lịch sử. Migration mới `sales-reject.ts` mở rộng ràng buộc. Chạy migration trước khi phát hành bản API mới.
- **NestJS, nguyên nhân lỗi 500** (`nestjs/http.md`, `nestjs/operations.md`): `failure()` ghi tên lỗi, mã, bảng, ràng buộc và vị trí vào log của request. Không ghi thông báo gốc của driver. Lỗi cấu hình dùng `StartupError` và nêu tên trường sai.
- **ESLint Angular** (`angular/conventions/eslint.md`): công bố `eslint.blueprint.mjs` và bốn rule trong `eslint-rules/index.mjs`. Mẫu Angular phải sạch với chính cấu hình này. `id-denylist` được thay bằng `naming-convention` vì rule cũ bắt cả khóa `data` của route.
- **Điều hướng Angular** (`angular/ui-patterns.md`, `angular/conventions/accessibility.md`): dùng `<a routerLink>` hoặc `<a mat-flat-button>`, không gắn `routerLink` lên `sd-button`.

Lỗi nhỏ sửa cùng:

- Tồn kho trực tiếp chỉ báo mất kết nối sau 5 giây, vì server chủ động đóng luồng sau 60 giây.
- Webhook xuất bản so sánh khóa bằng `timingSafeEqual`.
- Trang tạo và sửa trong `validation/angular-consumer` đặt nút “Lưu” đúng slot `headerRight`. Trước đó nút rơi xuống thân trang. Cảnh báo `NG8011` nay làm build dừng.
- Mẫu quyền thống nhất `MDM_PRODUCT_C_*`. Mẫu host dùng `canceledNavigationResolution: 'computed'`.

### Kiểm tra đã chạy

Chạy trong bản sao tạm trên Windows, Node 26.13.0, PostgreSQL nhúng. Máy tải nặng nên một số lượt E2E nới thời gian chờ bằng cấu hình tạm, không đưa vào repo.

- Site: `check:sync` PASS với 53 trang, 32 thư mục, 46 Markdown và 105 block example. Unit 25/25. Build PASS. Playwright 154 ca đạt, 10 ca bỏ qua theo viewport.
- Angular: foundation PASS, gồm lint 16 mẫu và 31 ca cho 12 rule. Kiểm kiểu E2E PASS. Unit 14/14. Build AOT PASS. E2E 58/58.
- React: foundation 10/10. Next.js build PASS và E2E 38/38. SPA build PASS và E2E 6/6. API dùng chung 4/4.
- NestJS: build và lint PASS. Chạy riêng từng file: `api` 11/11, `product` 9/9, `operations` 7/7, `architecture` 2/2, `inventory` 2/2.
- NestJS với cả hai frontend: bài đơn hàng 4/4, bài sản phẩm 3/3.
- Bài kiểm tra mới cho phiên Next.js trượt trên bản cũ và đạt trên bản sửa. `NG8011` làm bản Angular cũ dừng build.

Chưa đạt hoặc chưa chạy:

- Chạy cả 34 bài NestJS trong một lượt có 7 bài trượt. Hai bài `preflight` trượt vì máy dùng Node 26. Năm bài `api` nhận HTTP 500 khi máy quá tải, vì mở kết nối PostgreSQL vượt `connectionTimeoutMillis: 3000`. Cấu hình này có từ trước. Chạy riêng file `api` thì đạt.
- Trên Windows, một số lượt còn trượt ở bước xóa thư mục PostgreSQL tạm (`EBUSY`), sau khi các bài đã đạt.
- `check:image` chưa chạy vì máy không có Docker. Kết quả trên Node 24 và image xem ở CI của PR #17.

Bài E2E cũ đổi cách tìm từ nút sang liên kết theo quy tắc mới. Không bớt assertion.

### Quyết định cần maintainer xem lại

- `reject` trả đơn về nháp và chưa có trường lý do.
- Hàm chỉ dựng địa chỉ được đặt tên theo kết quả với hậu tố `Url` hoặc `Path`.
- Rule ESLint mới ở mức `warn`. Mô hình đơn hàng dùng chung với React không áp rule đặt tên Angular.

### Còn mở

- Bốn điểm của NestJS từng ghi ở đây (khóa tạo sản phẩm, danh mục 500 dòng, kiểm tra sức khỏe, lỗi hết thời gian chờ) đã xử lý ngày 25/12/2026.
- Mẫu route Angular chưa được kiểm chứng cùng guard thật. Trang đơn hàng Angular còn dùng `fetch` trực tiếp.
- Năm quy ước Angular còn ở trạng thái bản nháp. React chưa có tài liệu ESLint và CSP.

## Site: trình bày lại trang chủ, Explorer và trang bài đọc — 24/12/2026

PR #16, nhánh `feat/site-presentation`, tách từ `main` tại `470802f`. Chỉ đổi `site/`; Markdown trong `angular/`, `react/` và `nestjs/` không đổi, nội dung trang và `page-map.json` cũng giữ nguyên.

- Explorer hiện sơ đồ luồng của trang ngay trên code và làm sáng chặng của bước đang xem. Dữ liệu `hero` và `focus` đã có sẵn cho các trang này nhưng trước đây không được hiển thị. Ba trang `bp-tree`, `bp-assets`, `bp-testing` dùng `hero` loại `tree` nên vẫn chưa hiện trong Explorer.
- Thêm “Bước trước”, “Bước sau” và nút “Ngắt dòng”. Trang có một file thì ẩn cây file. Trên mobile, code nằm ngay dưới các bước.
- Trang chủ đặt “Bạn đang cần” cạnh tiêu đề để cây thư mục lên cao hơn. Ba màu Application (Host ở NestJS), Module và Feature dùng chung cho cây, nhãn và breadcrumb.
- Ảnh chụp, bảng Đúng/Sai và cây ASCII nằm trong cột chính thay cho cột phụ 250px.
- Sửa lỗi: nhãn bước bị cắt khi mở trang, số trong chú thích ảnh không đọc được, ligature làm `===` khác file nguồn.

### Kiểm tra đã chạy

Chạy trong bản sao tạm trên Windows, Node 26.13.0, máy đang tải 100% CPU.

- Site: `check:sync` PASS với 53 trang, 32 thư mục, 46 Markdown và 101 block example. Unit 25/25. Build PASS. Playwright 149 ca đạt, 10 ca bỏ qua theo viewport, 5 ca hết 30 giây; chạy lại riêng 5 ca đó đều đạt. Không bớt hay nới bài kiểm tra cũ; thêm 5 bài mới.
- Angular: foundation PASS, 14 unit, build AOT và 56 E2E đạt, trong đó 2 ca đạt ở lần chạy lại.
- React: foundation 10/10, Next.js build và 33 E2E đạt, trong đó 1 ca đạt ở lần chạy lại. SPA build và 6 E2E đạt. API dùng chung 4/4.
- NestJS: build và lint đạt. Trong 30 bài, 2 bài `preflight` trượt vì máy dùng Node 26. `architecture.test.mjs` trượt khi Markdown checkout ở dạng CRLF và đạt khi đổi sang LF. Một bài API trượt lần đầu với HTTP 500 rồi đạt khi chạy lại. E2E đạt 4/5; ca còn lại trượt lúc xóa thư mục PostgreSQL tạm trên Windows (`EBUSY`).
- Chưa chạy: `check:image` vì máy không có Docker, và `check:e2e-types` của Angular.

### Kết quả review

Review ba nhóm tại `470802f` tìm ra năm lỗi đã tái hiện bằng cách chạy. Cả năm được sửa ở mục “Sửa lỗi Blueprint sau review”.

## Kiểm chứng image NestJS tối giản — 18/12/2026

Nhánh `docs/minimal-runtime`. Trang N-09 và `nestjs/operations.md` bổ sung hai bước về Distroless, chạy ba tiến trình, kiểm kê và diễn tập bản phát hành. Ví dụ Dockerfile dùng chung cho trình xem mã và consumer. Dịch vụ cần binary riêng như OCR có tiêu chí đối chiếu dữ liệu. Không thêm phụ thuộc OCR vào NestJS.

- `validation/nestjs-consumer` có lệnh `npm run check:image -- --scan`. Job `image` build trực tiếp từ block Markdown, kiểm tra UID và phiên bản Node, chạy migration, worker và API trên mạng nội bộ với PostgreSQL tạm. Trivy quét image theo ID. Xem artifact `nestjs-image-inventory` và trạng thái trong biên nhận trước khi đánh giá rủi ro.
- Đã chạy `check` của consumer với 30 bài đạt. Site qua kiểm tra đồng bộ 53 trang và 101 ví dụ, 25 bài kiểm thử, build và Playwright trên desktop và mobile với 144 bài đạt và 10 lượt bỏ qua theo thiết bị.
- Trên máy kiểm thử dùng VFS, đóng gói mã đã biên dịch và dependency production từ lockfile vào cùng nền Distroless bằng một bước sao chép. Đã thử migration, outbox rỗng, HTTP 401 từ container khác và Trivy với dữ liệu trong hạn. Biên nhận cục bộ ghi rõ cây làm việc có thay đổi. Dùng kết quả job `image` để kiểm tra đầy đủ Dockerfile nhiều giai đoạn và revision của PR.
- Không đổi API hoặc hợp đồng giao diện. Giữ bài E2E giữa hai frontend và NestJS trong job `sales`. Khi thay digest, kiểm tra cả image, báo cáo quét và lệnh vận hành của consumer.

## Site: tiêu đề không còn bị đóng khung lúc mở trang — 18/12/2026

Nhánh `fix/site-title-focus-ring`. Chỉ sửa site; Markdown không đổi.

- Router đặt focus vào `#page-title` sau mỗi lần dựng trang, kể cả lần mở đầu. Khi thao tác gần nhất là phím (Enter ở thanh địa chỉ, F5), Chrome vẽ viền `:focus-visible` 3px quanh tiêu đề. Bản main trước redesign cũng vậy.
- Nay lần mở đầu không đặt focus. Khi chuyển trang trong site vẫn đặt focus vào tiêu đề để trình đọc màn hình đọc tên trang mới, nhưng `#page-title:focus` không vẽ viền vì tiêu đề không bấm được.
- E2E mới: mở deep link và tải lại thì tiêu đề không có focus. Chuyển trang bằng Enter trên breadcrumb và trên thẻ chủ đề thì tiêu đề có focus, `:focus-visible` khớp và `outline-style` là `none`.

### Kiểm tra đã chạy

- Trên Node 26.13.0 tại máy: `npm run check:sync` PASS với 53 trang, 32 thư mục, 46 Markdown và 100 block example. `npm test` đạt 25 test. `npm run build` PASS.
- `npm run test:e2e` đạt 144 ca, bỏ qua 10 ca theo cấu hình viewport, không ca nào lỗi.
- Bỏ phần sửa JS và CSS thì test mới lỗi ở bước mở trang. Bỏ riêng dòng CSS thì test lỗi vì viền là `solid`.

## Site: trang chủ one page theo cây thư mục — 18/12/2026

Merge vào main qua [PR #12](https://github.com/sdcorejs/sdcorejs-blueprint/pull/12) tại `9a3977b` và đã xuất bản lên [GitHub Pages](https://sdcorejs.github.io/sdcorejs-blueprint/).

- Bỏ sidebar. `#/`, `#/nextjs` và `#/nestjs` là sơ đồ thư mục: cây bên trái, panel chi tiết bên phải. Bấm một thư mục để xem vai trò tóm tắt từ Markdown kèm nguồn, các chủ đề nên đọc và code mẫu trích từ block. Hàng “Bạn đang cần” dùng lại công việc trong home JSON. Trang dùng chung nằm ở “Áp dụng cho mọi thư mục”. Quy tắc chung và Kiểm chứng giữ ở cuối trang.
- Dữ liệu ở `site/content/map/<stack>.json`: 14 thư mục Angular, 9 Next.js, 9 NestJS. Build dùng lại file code của trang khi trùng block nên `data.js` tăng từ 3438 lên 3560 KB.
- Ô tìm chuyển lên header, vẫn không cần gõ dấu, có ↓, Enter, Escape. Trên màn hẹp mở bằng nút kính lúp. Trang chi tiết có breadcrumb `← Sơ đồ thư mục / <thư mục> / <mã trang>`; quay về sơ đồ chọn lại đúng thư mục. Deep link, alias `#/react` và trang SPA lưu trữ giữ nguyên.
- `check:sync` kiểm thêm sơ đồ: `ref` tồn tại và đúng framework, code chỉ lấy từ block Markdown, `range` nằm trong block, trang tồn tại và không thuộc nhóm lưu trữ, mọi trang đang hiển thị có chỗ trên sơ đồ, không viết cứng phiên bản và dấu đồng bộ cho từng nguồn. `sync:accept` ghi dấu vào file sơ đồ.
- E2E thay danh sách “Tất cả trang” và sidebar bằng kiểm tra bấm mọi thư mục phải tới đủ trang của framework. Thêm test sơ đồ (chọn thư mục, công việc, quay về từ breadcrumb, bàn phím), test code của thư mục khớp đúng đoạn block nguồn, kiểm tra cuộn ngang của sơ đồ ở 5 kích thước và test ô tìm.
- Sửa thêm: ghi chú nguồn dưới khối code xuống dòng với đường dẫn dài (tràn 74px ở 390px), chữ phụ trong kết quả tìm đủ contrast khi hover. Link “Bỏ qua tới nội dung” trước đây đổi hash thành `#main` và hiện “Không tìm thấy trang”; nay chỉ chuyển focus vào nội dung, có e2e kiểm tra.

### Kiểm tra đã chạy

- Trước khi sửa, trên `84176a7`: `check:sync` PASS, 21 unit test, build PASS, Playwright 135 đạt và 3 lỗi deep link trên mobile khi đang build lại `dist/` song song. Chạy riêng 3 ca đó trên bản main sạch thì đạt.
- Sau khi sửa, trên Node 26.13.0 tại máy: `npm run check:sync` PASS với 53 trang, 32 thư mục trên sơ đồ, 46 Markdown và 100 block example. `npm test` đạt 25 test, gồm 4 test mới cho sơ đồ. `npm run build` PASS.
- `npm run test:e2e` đạt 142 ca Playwright, bỏ qua 10 ca theo cấu hình viewport, không ca nào lỗi.
- Đã mở site trong trình duyệt ở 1440px và 390px: chọn thư mục, công việc, tìm `phan quyen` và `duyet don`, vào `#/bp-routes` rồi quay về sơ đồ.
- CI của PR #12 đạt 7 check: `foundation`, `consumer`, `site` (chạy `npm run check` trên Node 24.19.0), `nextjs-consumer`, `react-foundation`, `react-spa` và `sales`.
- Workflow GitHub Pages build và deploy `9a3977b` thành công. Site trực tuyến có sơ đồ cho cả ba nhóm, 14 thư mục Angular, không còn sidebar.

### Còn mở

- Maintainer cần rà 32 đoạn tóm tắt trên sơ đồ theo Markdown nguồn.
- Quy tắc 4 trong `AGENTS.md` mới nói tới `page-map.json`; cách khai báo sơ đồ chỉ nằm trong `site/README.md`. Maintainer quyết định có ghi thêm vào `AGENTS.md` hay không.
- Nội dung Markdown không đổi trong nhánh này.

## Core NestJS 1.4.1 và ứng dụng hiện hữu

- Consumer cài [1.4.1](https://github.com/sdcorejs/sdcorejs-nestjs/releases/tag/v1.4.1) từ npm, khớp commit `eaf00de`. Các nhóm Product khai báo riêng mã A cho API và C cho Angular. Next.js vẫn đọc cờ từ phiên.
- Trang `#/nest-migration` và `nestjs/migration.md` cùng mô tả kiểm tra trước khi nâng, giữ contract, chủ giao dịch và diễn tập quay lui. Chạy `node validation/nestjs-consumer/preflight.mjs <thư-mục-api>` sau khi cài dependency. Công cụ chỉ phát hiện các mẫu tĩnh đã nêu trong tài liệu.
- Đã chạy build, lint, 28 kiểm tra Node và 5 luồng trình duyệt trên PostgreSQL thử nghiệm, đồng bộ 53 trang và mở trang nâng cấp trong Playwright. Đối chiếu kết quả toàn bộ test site trên CI trước khi merge. Mỗi ứng dụng vẫn phải kiểm chứng riêng các kết nối bên ngoài.

## Core NestJS 1.4 và Blueprint

Bản này tích hợp ba commit `63cfff5`, `4d0badd`, `125b49b` cùng phần nâng cấp dưới đây. Các mốc ngày 16/12 mô tả trạng thái trước tích hợp.

- Consumer cài `@sdcorejs/nestjs@1.4.0` từ npm, khớp [tag v1.4.0](https://github.com/sdcorejs/sdcorejs-nestjs/releases/tag/v1.4.0) tại `eff0262`. TypeORM, platform-express và BullMQ dùng đúng peer của Core. Giữ TypeORM và PostgreSQL.
- Identity xác minh phiên cho `VerifiedPermissionGuard` và gắn mã request của server. Chi tiết Product trả `canUpdate`, `canStar` và `canArchive`. Chỉ cho xóa khi có quyền và hết tồn, kiểm tra lại dưới khóa khi ghi.
- Product dùng `@Scoped` với ID số, `updateVersioned` và `softDelete`. Truyền cùng QueryRunner cho dữ liệu, audit bắt buộc và biên nhận. Sales giữ khóa kho, lịch sử nghiệp vụ và outbox. Xem [migration Product](nestjs/product-data.md) và [luồng ghi](nestjs/product.md).
- Site lấy phiên bản từ consumer. Mở `#/nestjs`, `#/nest-product-data/buoc-7` và `#/nest-product-data/buoc-8` để xem lệnh ghi và migration audit. Kiểm tra đồng bộ 52 trang, 45 Markdown và 100 block example.
- Kiểm chứng trên Node 24.22.3 bằng `npm ci`, `npm ls` và `npm audit --omit=dev` ở consumer NestJS. Trích 35 file TypeScript và cấu hình ESLint. Build strict, lint và 24 test đạt trên PostgreSQL tạm. Đã kiểm tra ID trùng giữa tenant, ghi trùng, thay đổi tồn, lỗi audit và lỗi ghi biên nhận. Bộ riêng Angular và Next.js đạt lần lượt 56 và 33 ca Playwright. Angular Foundation, React Foundation và bộ tương thích SPA đều qua.
- Cả 5 ca tích hợp Angular, Next.js, NestJS và PostgreSQL qua Playwright đều đạt. Kiểm tra trực tiếp CREATE, UPDATE và SOFT_DELETE sau khi đổi giao diện. Site qua 21 test và 136 ca Playwright, 10 ca bỏ qua theo cấu hình viewport.

Mẫu chỉ tạo bảng audit cho database chưa có bảng này. Với host đã có bảng hệ thống, dùng [hướng dẫn nâng cấp](https://github.com/sdcorejs/sdcorejs-nestjs/blob/v1.4.0/docs/migration-1.4.md) theo từng module. JobRun và FileAttachment được mô tả trong tài liệu vận hành. Mẫu chạy outbox và dùng tham chiếu tệp, chưa bật scheduler hoặc dịch vụ lưu tệp thật. Không dùng phiên fixture ngoài bộ kiểm chứng.

## Chuẩn hóa sáu nhóm NestJS — 16/12/2026

Nhánh cục bộ `feat/nestjs-blueprint` tiếp nối `4d0badd` và `63cfff5` trên `53527e7` của main. Khi tích hợp cần mang theo cả ba commit. Chưa push, chạy GitHub Actions hay xuất bản site.

1. [Cấu trúc](nestjs/architecture.md) dùng `src/modules/<module>/features/<feature>`. Chọn Simple, Standard hoặc Complex theo từng nghiệp vụ. Đối chiếu tên file, `index.ts` và provider công khai qua Nest exports.
2. [Dữ liệu Product](nestjs/product-data.md) tách entity, DTO, mapper, repository và migration. Nâng được schema Sales có sẵn giá và tồn. Giữ tenant theo danh tính đã xác thực trong SDCore và kiểm tra phạm vi ở từng truy vấn.
3. [CRUD Product](nestjs/product.md) hỗ trợ phân trang của cả Angular và Next.js. Sửa tên giữ nguyên mã và trạng thái. Tạo thiếu mã sinh `AUTO-<id>`. Xóa mềm cần quyền, xác nhận trên giao diện và `If-Match`. Trả 412 khi phiên bản cũ, 409 khi còn tồn khả dụng. Chỉ hiện nút xóa khi backend công bố khả năng này.
4. [Sales](nestjs/sales.md) tách truy vấn, policy, repository và use case. Đơn, tồn kho, audit và sự kiện duyệt cùng giao dịch. Phân quyền Product độc lập với Sales.
5. [Vận hành](nestjs/operations.md) tách cấu hình, migration, outbox, HTTP client và worker. `node dist/main.js notify` xử lý tối đa 20 lượt mỗi lần gọi. Dùng lease 30 giây, giới hạn 5 lần thử và giữ nguyên ID sự kiện khi gửi lại.
6. [ESLint](nestjs/conventions/eslint.md) kiểm tra hướng phụ thuộc, import sâu, alias, re-export và cách đọc cấu hình. Cập nhật [mẫu hướng dẫn](nestjs/AGENTS.template.md), [kiểm thử](nestjs/testing.md), [workflow](.github/workflows/nestjs.yml) và site. NestJS có 12 trang với bốn trang mới `#/nest-product-data`, `#/nest-product`, `#/nest-operations` và `#/nest-lint`.

### Kết quả trên Node 24.22.3

- `npm ci --prefix validation/nestjs-consumer` và `npm --prefix validation/nestjs-consumer run check` đạt 21 test. Trích 34 file TypeScript và một cấu hình ESLint từ Markdown. Đã kiểm tra cây thư mục, build strict, lint, migration, quyền, ghi đồng thời, rollback và retry với PostgreSQL tạm. Đã thử riêng `migrate`, khởi động API, gửi và duyệt một đơn, gọi `notify` hai lần. Bên nhận HTTP cục bộ nhận đúng một sự kiện trong lần thử này.
- `npm --prefix validation/nestjs-consumer run test:e2e` đạt 5 ca Playwright với NestJS và PostgreSQL. Hai chiều lập và duyệt Sales, hai chiều tạo và chỉnh sửa Product gồm cả xóa từ tab cũ, và tài khoản chỉ đọc ở cả hai giao diện.
- `run check` của Angular Foundation đạt 18 tài liệu, 129 liên kết, 19 TypeScript, 3 SCSS, DI, HTTP và lazy route. Angular consumer đạt 14 test, AOT, kiểm tra bundle và 56 Playwright. React Foundation đạt 10 test. Next.js consumer đạt 4 test HTTP SQLite, build production và 33 Playwright. SPA cũ đạt build và 6 Playwright.
- `npm --prefix site run check:sync` đạt 52 trang, 45 Markdown và 99 block example. So khớp toàn bộ 99 mẫu trên site với các file được trích cho consumer và cả ba bản tải xuống `AGENTS.md` với Markdown nguồn.
- Dựng lại từ `53527e7` với thay đổi của nhánh, cài sạch bằng `npm ci` và chạy lại `run check` cho NestJS và site. Đã sửa nút tải mẫu NestJS bị lặp. Site đạt 21 unit test, build và 136 Playwright. Bỏ qua 10 ca theo cấu hình kích thước màn hình. Đối chiếu `site/dist` và code NestJS được trích giữa hai bản dựng, kết quả giống nhau.
- Tổng các bộ đạt 306 test, trong đó 236 Playwright. Mỗi bộ chỉ tính một lần.

### Giới hạn áp dụng

Phiên do fixture tạo, gửi thông báo tới loopback. Host thực cần cấp danh tính và quyền, đặt lịch worker và xử lý trùng sự kiện tại bên nhận. Chưa thử với IdP, dịch vụ thông báo ngoài, tải nhiều máy hoặc quy trình niêm yết giá. SKU mới chưa có giá sẽ không được bán. Bộ kiểm chứng SQLite vẫn chạy độc lập. Playwright có cảnh báo exit hook của embedded-postgres, fixture đã chờ shutdown và kiểm tra sau chạy không thấy tiến trình hay cluster tạm còn lại.

## NestJS và luồng Sales giữa hai ứng dụng — 16/12/2026

Nhánh cục bộ `feat/nestjs-blueprint` tiếp nối `63cfff5` của giai đoạn 6–10. `origin/main` ở `53527e7` khi kiểm tra. Cần mang theo cả hai commit khi tích hợp. Chưa push hoặc xuất bản site.

- [NestJS](nestjs/README.md) dùng module Identity, MDM, Inventory và Sales. Một use case điều phối giao dịch PostgreSQL. Mẫu dùng NestJS 11.2.8, @sdcorejs/nestjs 1.3.1, TypeORM và PostgreSQL 17.12. Lấy danh tính đã xác minh từ request context, lọc tenant tường minh trong SQL và kiểm lại phiên sau khi chờ khóa. [Hướng dẫn áp dụng](nestjs/architecture.md) nêu cách lựa chọn cho CRUD, giao dịch nhiều bảng và ứng dụng cũ.
- [Bộ tích hợp](validation/nestjs-consumer/README.md) trích TypeScript từ Markdown và có [workflow CI](.github/workflows/nestjs.yml) cho hai frontend. Chưa chạy trên GitHub Actions. Angular có gateway kiểm thử `--sales-nest`. Next.js dùng App Router và đã sửa lỗi đăng xuất chủ động chuyển nhầm sang trang hết phiên. Mặt hàng chưa có dòng tồn trả số khả dụng 0.
- Site thêm `#/nestjs` và 8 trang. `#/nextjs` là điểm vào nhóm Next.js. Giữ alias `#/react` và liên kết SPA cũ để tra cứu. Ba trang `#/bp-ai`, `#/next-ai`, `#/nest-ai` hiển thị và cho tải `AGENTS.md` từ đúng mẫu của Angular, Next.js và NestJS. Không có mẫu React thuần.

### Kiểm chứng NestJS và các phần liên quan trên Node 24.22.3

- `npm --prefix validation/nestjs-consumer run check` biên dịch 10 file và đạt 9 test HTTP trên PostgreSQL riêng. Đã thử cách ly tenant, tự duyệt, phiên bị thu hồi khi chờ khóa, giá đổi, SKU chưa có tồn, tranh chấp, retry, thiếu hàng dòng hai và rollback khi ghi audit lỗi.
- `npm --prefix validation/nestjs-consumer run test:e2e` đạt cả hai chiều Next.js và Angular từ lập, lưu nháp, mở lại, gửi tới duyệt và đăng xuất. Tab cũ nhận 412 và giữ dữ liệu. Tổng 41.600 VND, lịch sử có ba phiên bản, ID thao tác duyệt khớp audit và log, tồn còn 7 và 5. Sau đăng xuất, Nest từ chối phiên cũ.
- `run check` của Angular Foundation đạt 18 tài liệu, 128 liên kết, 19 TypeScript, 3 SCSS, DI, HTTP và lazy route. Angular consumer đạt type-check, 13 test, AOT, kiểm tra bundle và 56 Playwright. React Foundation đạt 10 test. Next.js consumer đạt 4 test HTTP SQLite, build production và 33 Playwright. SPA cũ build và đạt 6 Playwright.
- `npm --prefix site run check` đạt 48 trang, 41 Markdown, 73 block example, 19 unit test, build và 126 Playwright. Bỏ qua 10 ca theo cấu hình viewport. Đối chiếu 73 mẫu với code đã trích và ba file tải xuống với Markdown nguồn. Tổng các bộ có 278 test đạt, trong đó 223 Playwright.
- Đã áp dụng thay đổi lên bản sạch từ `53527e7`, dùng `npm ci` cho NestJS, Angular, Next.js và site. Chạy lại HTTP, build production hai frontend, E2E Sales, kiểm tra đồng bộ, unit test, build site và 8 ca Playwright trên desktop và mobile cho hai trang kiến trúc, liên kết nguồn và mẫu tải xuống. Kiểm tra PostgreSQL đã đóng và không còn thư mục cluster tạm.

### Phạm vi còn mở

Chỉ Sales và phiên liên quan dùng NestJS trong E2E. Hai người dùng nhận cookie do fixture cấp. Chưa kiểm đăng nhập IdP, kho tệp ngoài, outbox, nhiều máy hay tải production. Các bài Product và Catalog vẫn dùng bộ thử riêng. Còn cảnh báo dependency khi cài, Sass và CommonJS của Angular, `use client` trên Vite và exit-hook của embedded-postgres khi Playwright thoát. Fixture chủ động chờ đóng Nest và PostgreSQL.

## Roadmap giai đoạn 6–10 — 16/12/2026

[PR #9](https://github.com/sdcorejs/sdcorejs-blueprint/pull/9) đã vào `main` tại `53527e7`. Phần tiếp theo nằm trên nhánh cục bộ `feat/blueprint-roadmap-6-10`. Chưa push hoặc xuất bản site.

6. **Phục hồi khi ghi.** [Next.js](react/nextjs/actions.md) giữ cùng khóa tạo sau 504 và cho đối chiếu phiên bản khi gặp 412 cả lúc tắt JavaScript. Bản nháp khác phiên bản phải được người dùng chọn lại. [Angular](angular/ui-patterns.md) khóa trường đang lưu, bỏ qua phản hồi về muộn khi chuyển trang và xác nhận thành công khi người ghi thiếu quyền xem chi tiết.
7. **Đọc dữ liệu và điều hướng.** Danh sách và chi tiết Product trên Next.js nhận thông tin phiên cùng dữ liệu trong một lượt đọc SSR. Tìm kiếm xem trước chỉ lấy số lượng. [Catalog](react/nextjs/public-catalog.md) thêm sitemap, đổi slug, gỡ sản phẩm và kiểm tra theo ngôn ngữ. Angular khôi phục bộ lọc, trang, thứ tự và focus khi quay về bảng trong từng mount.
8. **Đơn hàng nhiều bước.** [React](react/project-structure/order-editor.md) và [Angular](angular/order-editor.md) dùng chung [ba file TypeScript](validation/order-model.mjs) cho tra cứu MDM, kiểm tra tồn và xử lý đơn. Mỗi giao diện giữ editor theo đơn, có tìm sản phẩm bằng bàn phím, chiết khấu, tệp văn bản, bước xác nhận và cảnh báo khi rời bản nháp.
9. **Lập và duyệt.** Mở `/sales/order` hoặc `/sales/order?order=<uuid>` từ Angular và [Next.js](react/nextjs/sales.md). Lưu nháp, mở lại, gửi và duyệt bằng hai danh tính cùng tenant. API kiểm tra giá và phiên bản, giữ kho và ghi lịch sử trong một giao dịch. Next.js tải riêng lịch sử qua Suspense. Lỗi lịch sử không làm mất form.
10. **Vận hành.** [Hướng dẫn](react/nextjs/operations.md#hai-tiến-trình-và-audit) đối chiếu X-Request-ID với audit. [Test hai tiến trình](validation/product-api/cluster.test.mjs) kiểm tranh chấp giữ kho, SSE, thu hồi phiên, khởi động lại và 120 lượt đọc hoặc gửi lại lệnh từ 12 client. [Test Sales](validation/product-api/sales.test.mjs) kiểm rollback nếu thiếu hàng ở dòng thứ hai.

Site thêm `#/bp-order`, `#/react-order`, `#/next-sales` và cập nhật các trang Product, quyền, phiên, SSR, catalog và vận hành. Mã trong Code Explorer được trích trực tiếp từ Markdown.

### Kiểm tra cục bộ trên Node 24.22.3

- `npm --prefix validation/angular-foundation run check` đạt 17 tài liệu, 118 liên kết, 19 TypeScript, 3 SCSS, DI, HTTP và lazy route. `npm --prefix validation/angular-consumer run check` đạt type-check E2E, 13 test Angular, AOT, kiểm tra bundle và 56 Playwright. Còn cảnh báo Sass và CommonJS từ dependency.
- `npm --prefix validation/react-foundation run check` biên dịch 10 mẫu, đạt 10 test gồm đơn 500 dòng. `npm --prefix validation/nextjs-consumer run check` đạt 4 test HTTP SQLite, build production Next.js 16.5.1 từ 41 mẫu và 33 Playwright. Kịch bản phục hồi tạo lỗi 503 có chủ đích. `npm --prefix validation/react-spa run check` build 13 mẫu và đạt 6 Playwright. Vite cảnh báo về chỉ thị `use client` trong bundle trình duyệt.
- `npm --prefix site run sync:accept` sau khi đối chiếu nội dung. `npm --prefix site run check` đạt đồng bộ 38 trang, 31 file Markdown, 63 block example, 17 unit test, build và 102 Playwright. 10 ca bỏ qua theo cấu hình viewport. Đối chiếu mã của 63 mẫu trong `site/dist/data.js` với mã đã trích cho các bộ kiểm chứng.
- Tổng cộng 241 test đạt, trong đó 197 ca Playwright. Đã kiểm luồng mở lại và duyệt đơn với người lập dùng màn hình 390 px trên cả hai framework.
- `git diff --cached --check` đạt. Đã áp dụng thay đổi trên bản sạch từ `53527e7`, so khớp từng file, trích lại mã Angular, React, Next.js và SPA rồi chạy lại 4 test HTTP SQLite.

### Phạm vi áp dụng

- [API tham chiếu](validation/product-api/README.md) dùng SQLite WAL trên cùng máy. SSE phát snapshot mới theo chu kỳ kiểm tra 500 ms. Muốn mở rộng sang nhiều máy cần đo lại tải, thiết kế lưu trữ và phân phối sự kiện. Chưa kiểm thử SSO, CMS thật, CDN hoặc backend bên ngoài. Tài khoản giả lập chỉ phục vụ kiểm thử cục bộ.
- Angular Product dùng Core UI và HTTP mock. Hai màn Sales dùng HTML gốc, có JavaScript. Chưa kiểm chứng drawer của Core hay Core React. Mẫu giới hạn 500 dòng, tệp `.txt` UTF-8 tối đa 4 KiB. Cần kho tệp riêng khi mở rộng. Host tích hợp đăng nhập, kiểm soát origin và phát tín hiệu khi đổi phiên. Gateway 404 cho Next.js vẫn là phần tích hợp tùy chọn.

## Năm giai đoạn sau review React và Next.js — 15/12/2026

[PR #8](https://github.com/sdcorejs/sdcorejs-blueprint/pull/8) đã vào `main` tại `b43accf`. Năm giai đoạn dưới đây được phát triển từ commit đó trên nhánh `feat/blueprint-production-patterns`. Khi merge vào `main`, [workflow GitHub Pages](.github/workflows/site-pages.yml) build và xuất bản site.

1. [Phiên](react/nextjs/caching.md), [ghi dữ liệu](react/nextjs/actions.md) và [form](react/project-structure/state-management.md) xử lý đổi tài khoản, đăng xuất liên tab, bản nháp theo phiên, retry sau mất phản hồi và xung đột phiên bản. Giữ HTML của list, detail và update khi tắt JavaScript. Có [hàm cho gateway](react/nextjs/app-router.md#html-404-tại-gateway) để thay tài liệu HTML 404 động, giữ nguyên status và các phản hồi RSC, API. Host phải ghép hàm này nếu cần hỗ trợ 404 khi tắt JavaScript.
2. [Catalog](react/nextjs/public-catalog.md) có SSG cho tiếng Việt và Anh, metadata, canonical, alternate và ISR chi tiết theo ngôn ngữ. Webhook có xác thực làm mới nội dung lẫn metadata.
3. [Bảng và tương tác](react/nextjs/interactions.md) dùng URL cho trang, thứ tự và từ khóa. Hủy truy vấn xem trước khi gõ tiếp. Đánh dấu yêu thích có hoàn tác. Kiểm tra trang 100.000 của 199.999 sản phẩm trong SQLite.
4. [Vận hành](react/nextjs/operations.md) có [API HTTP SQLite](validation/product-api/README.md) dùng chung, phạm vi tenant theo phiên, ghi nguyên tử, SSE và log theo request ID. Kiểm tra hai lệnh cập nhật đồng thời và khởi động lại từ file. Phiên và các tình huống lỗi giả lập nằm trong bộ kiểm thử.
5. [React SPA](react/spa/README.md) dùng Vite và React Router, dùng lại Foundation và có [job CI riêng](.github/workflows/react-nextjs.yml). Site thêm `#/next-public`, `#/next-interactions`, `#/next-operations` và `#/react-spa`. Các trang liên quan, lệnh kiểm chứng và liên kết mã nguồn được cập nhật cùng Markdown.

[Angular](angular/project-structure/services.md#feature-api-service) và consumer kiểm đủ trường cho DTO bảng, ID và phiên bản khi sửa. Khóa tạo dùng lại trong cùng form. Khi xung đột, giữ draft và khóa lưu, chỉ thử lại GET nếu đọc lỗi, sau đó cho người dùng chủ động chọn bản mới. Host bỏ cây route và quyền cũ khi nhận tín hiệu đổi tài khoản hoặc khôi phục từ bfcache. Đã đồng bộ BP-07 và BP-18 theo nội dung Angular.

### Kiểm tra cục bộ

- Node 24.22.3. `npm --prefix validation/angular-foundation run check` đạt 16 tài liệu, 107 liên kết, 14 TS, 3 SCSS, DI, hợp đồng HTTP và lazy routes. `npm --prefix validation/angular-consumer run check` đạt type-check E2E, 13 test Angular, AOT, bundle và 47 Playwright, gồm khôi phục sau lỗi đọc khi xung đột. Còn cảnh báo Sass và CommonJS từ dependency.
- `npm --prefix validation/react-foundation run check` biên dịch 6 mẫu và đạt 8 bài kiểm tra. `npm --prefix validation/nextjs-consumer run check` đạt 2 bài HTTP SQLite, build production với 31 mẫu và 26 Playwright. Lỗi 503 trong log là kịch bản phục hồi. `npm --prefix validation/react-spa run check` build 9 mẫu trên Vite và đạt 6 Playwright. Vite cảnh báo chỉ thị `use client` khi tạo bundle thuần trình duyệt.
- `npm --prefix site run sync:accept` sau khi đối chiếu nội dung, rồi `npm --prefix site run check:sync` đạt 35 trang, 28 file Markdown và 51 block example. `npm --prefix site run check` đạt 17 unit test, build và 96 Playwright. Có 10 trường hợp bỏ qua theo cấu hình viewport. Đã so khớp 34 file TS/TSX duy nhất giữa 15 trang React trên site và source trích cho cả ba consumer.
- `git diff --check` đạt. Đã dựng lại thay đổi trên một bản sạch từ `b43accf` bằng `git apply --whitespace=error`, so khớp file và trích lại mã nguồn cho cả ba consumer.

### Giới hạn khi áp dụng

- API tham chiếu chạy một tiến trình trên loopback. Bộ trình duyệt dùng SQLite trong bộ nhớ, hai bài HTTP kiểm tra lưu bền và phân trang riêng. DB dùng `NOCASE` cho thứ tự ASCII, lọc chuỗi con theo chữ thường tiếng Việt. Cần đo lại offset sâu, chọn collation phù hợp và thiết kế bus, cache cùng vòng đời khóa tạo cho nhiều instance.
- Chưa tích hợp IdP hay backend của dự án bên ngoài, Core React hoặc CDN. Angular vẫn dùng hợp đồng GET và fixture riêng. Host phải phát tín hiệu đổi phiên, dùng API có kiểm quyền cho từng thao tác và xác định dữ liệu nào được phép lưu ở trình duyệt. Đọc SSR riêng còn một lượt xác thực phiên trước khi gọi API dữ liệu.
- Trình duyệt có thể không phát `beforeunload`. Mẫu React phục hồi draft trong cùng tab khi được phép dùng `sessionStorage`. `next start` trực tiếp không chạy hàm gateway. Không dựa vào status 404 sau khi đã stream header.

## React Foundation và Next.js App Router — 15/12/2026

- Nền là `origin/main` tại `b28e8ee` (PR #7). Đã fast-forward nhánh `work`. Chưa push, chưa triển khai GitHub Pages.
- [React](react/README.md) hướng dẫn quyền sở hữu feature, entry phía client, model, service, form và state. [Next.js](react/nextjs/app-router.md) mở rộng với App Router, SSR, hydration, CSR theo tương tác, Route Handler, phiên, Server Actions và cache. Mẫu MDM/Product dùng HTML chuẩn, dữ liệu riêng theo request và DTO thu gọn. Điểm vào là `/mdm/product`.
- [Bộ trích](validation/extract-react.mjs) lấy trực tiếp TS/TSX từ Markdown cho [React Foundation](validation/react-foundation/README.md) và [Next.js consumer](validation/nextjs-consumer/README.md). Đã bổ sung [CI](.github/workflows/react-nextjs.yml). Môi trường kiểm tra dùng React 19.3.1, Next.js 16.5.1, TypeScript 6.0.3 và Node 24.22.3. Các phiên bản khóa trong manifest và lockfile.
- Khi đặt `loading.tsx` trên toàn bộ Product, Chromium tắt JavaScript chỉ hiện fallback dù nội dung có trong stream. Mẫu giới hạn loading vào update. Test list và detail kiểm tra phần nhìn thấy khi tắt JavaScript. Tồn kho chỉ gọi API khi bấm. Playwright dùng backend fixture riêng để kiểm cả fetch phía server.
- [Site](site/README.md) có tab React / Next.js ở `#/react` và 11 trang R-01 đến R-11. Xem `#/next-rendering` và `#/next-actions`. Mỗi nhóm có sidebar, tìm kiếm, phiên bản và kiểm chứng riêng. Tên file mẫu được phân biệt theo framework để `product.model.ts` có thể trùng đường dẫn ở hai nhóm. Đã đối chiếu 19 mẫu hiển thị với source trích cho Next.js và 20 trang Angular với bản build trước thay đổi.
- Kiểm tra cục bộ đạt sau `npm ci` gồm 6 test React Foundation và Next.js production build cùng 10 Playwright. Angular Foundation đạt 16 tài liệu, 100 liên kết, 14 TS và 3 SCSS. Site đạt check:sync (31 trang, 24 Markdown, 36 block), 17 unit test, build và 86 Playwright. Có 10 trường hợp bỏ qua theo cấu hình viewport. Đã kiểm tra `git diff --check`. Chưa chạy lại toàn bộ Angular consumer trong lượt này.
- Chưa kiểm chứng SPA độc lập, Core React, đăng nhập và API thật, cache CDN hoặc bảo vệ bản nháp mọi cách rời form. Khi ghép Core React, kiểm tra lại hợp đồng trang đầu và chiều sort theo đúng version. Fixture chỉ dùng kiểm thử. Workflow Pages hiện có sẽ xuất bản site khi thay đổi được đưa vào `main`.

## Hướng dẫn AI cho consumer — 14/12/2026

- [Hướng dẫn AI](angular/README.md#ai-review-và-áp-dụng-cho-consumer) tách review chỉ đọc và triển khai theo yêu cầu. README gốc có mẫu dùng trong AGENTS.md của consumer. Đã cập nhật BP-01, page-map và hướng dẫn ở root.
- Sau khi thêm hướng dẫn, foundation đạt 16 tài liệu và 94 liên kết. Site đạt check:sync, 14 unit tests, build và 2 Playwright BP-01 trên desktop/mobile. Chưa áp dụng vào repo consumer bên ngoài.

## Angular Application và phạm vi sở hữu — 14/12/2026

- Chuyển tài liệu từ `angular-portal/` sang [Angular](angular/README.md). [Cây thư mục và quyền sở hữu](angular/project-structure/README.md#quyền-sở-hữu) và BP-02 giải thích vị trí component, service và model, ngoại lệ `app/shared/` và `app/core/`. Giữ các chủ đề trong tài liệu hiện hữu. Các ghi chú cũ bên dưới có thể dùng tên và đường dẫn lịch sử.
- Detail dùng `:id`, update dùng `:id/update`. Consumer mẫu không có redirect cũ. Dự án có bookmark cần đánh giá migration. Đã cập nhật alias, quy ước public API, DI, quyền, quản lý state và budget mẫu. Sửa xuống dòng tên hằng trên site ở 390 px.
- Node 24.22.3, Linux. Foundation đạt 16 tài liệu, 89 liên kết, 14 mẫu TS và 3 SCSS. Consumer đạt type-check E2E, 13 Angular tests, build AOT và kiểm tra bundle (initial 958,91 kB), 43 Playwright. Còn cảnh báo Sass và CommonJS từ dependency. Site đạt đồng bộ 20 trang, 14 unit tests, build và 62 Playwright, 10 trường hợp bỏ qua theo project.
- Test DI root mô phỏng hai injector con dùng chung host. Consumer production vẫn dùng hai mount độc lập. Trong hai build tạm dùng một cấu hình root thay cho cấu hình theo mount, import provider từ entry chính làm routes MDM vào JS ban đầu (692.093 byte). Entry cấu hình riêng loại routes khỏi đó (691.959 byte), vẫn có provider và AssetService. Chưa thêm entry này vào mẫu nhiều host. Chưa kiểm chứng UI giữa hai module nghiệp vụ thực.
- Khi triển khai site, liên kết ngoài trỏ tới thư mục Markdown cũ cần chuyển sang `angular/`. Không thay đổi URL trang BP trên site.

## Quy ước đặt tên nhóm hằng — 12/12/2026

- Đồng bộ [Naming](angular/conventions/naming.md) và trang Naming. Enum và object `as const` dùng như enum cùng dùng PascalCase cho tên nhóm và member, ví dụ `ProductPermission.Create`.
- `site/` đạt `npm run check:sync`, `npm test` (14/14) và `npm run build` (20 trang). Không đổi block code.
- Kiểm tra nhóm hằng khi review. Cấu hình ESLint mẫu hiện chỉ có selector `enumMember` cho member của enum thật.

## Cộng tác và phản biện — 12/12/2026

- Bổ sung nguyên tắc áp dụng cho mọi phiên ở đầu [AGENTS.md](AGENTS.md). Đã đối chiếu với HEAD và xác nhận toàn bộ hướng dẫn cũ còn nguyên.
- `npm run check:sync` trong `site/` đạt (20 trang, 13 file Markdown, 17 block example). `git diff --check` đạt.
- Không còn điểm mở cho thay đổi này. Không đổi nội dung `angular-portal/` hay code mẫu nên không cần sửa site hoặc chạy lại validation Angular.

## Site trực quan và quy ước code — 06/11/2026

Nhánh `feat/blueprint-site`, PR vào `main`. Làm theo gói thiết kế `blueprint-handoff` (đối chiếu main ngày 05/11/2026).

- [AGENTS.md](AGENTS.md) ở root: nguồn sự thật và 10 quy tắc **Đồng bộ Markdown ↔ UI**, bắt buộc cho mọi PR sau này.
- `angular-portal/conventions/`: naming, signals, permission, accessibility, eslint — **bản nháp, chờ review**, link từ [Angular Portal](angular/README.md). Marker `example` của `product.model.ts` trong naming.md trùng path với services.md làm foundation FAIL (`Duplicate example`); đã đổi thành `<!-- excerpt: … -->`, không nới validator. `check:sync` kiểm excerpt vẫn là đoạn liên tục của block example gốc.
- [site/](site/README.md): Node 24, build tĩnh, font tự host, không gọi CDN. Code trích lúc build từ block Markdown, tô màu bằng Shiki dark-plus/light-plus (màu token chưa đạt 4.5:1 trên nền dòng highlight được chỉnh đậm/sáng nhẹ). Layout Explorer (2a) cho BP-02, 04–10, 17; Doc (1a) cho các trang còn lại. `page-map.json` ghi trang → `file#heading`, file code, file minh họa, ảnh và dấu đồng bộ.
- `npm run check:sync` kiểm 10 quy tắc: anchor tồn tại, code lấy từ block, excerpt khớp, checklist chỉ từ “Nghiệm thu”/“Kiểm tra trước bàn giao”, quote MUST/Tránh có nguyên văn trong Markdown, rule ESLint có trong eslint.md, ảnh có nguồn/ngày, không viết cứng phiên bản, mọi Markdown đều được map. Markdown đổi mà trang chưa rà thì FAIL, chỉ rõ file, dòng và trang; rà xong chạy `npm run sync:accept`.
- CI: job `site` trong `.github/workflows/angular-consumer.yml` chạy `npm run check` (check:sync, unit test, build, Playwright desktop + 390px). Deploy bằng `.github/workflows/site-pages.yml` khi push `main`.

Kiểm tra đã chạy thật trên Node 24.22.1 (Windows):

- `validation/angular-foundation` `npm run check`: PASS — 16 tài liệu Markdown, 86 liên kết, 14 mẫu TypeScript (thêm `order-line.component.ts` của signals.md), 3 SCSS.
- `validation/angular-consumer` `npm run check`: PASS — e2e type-check, 12 Angular spec (6 file), production build + bundle check, 43 Playwright. Assertion đếm block example trong `scripts/prepare.mjs` đổi 16 → 17 có ghi chú: mẫu signals chỉ được trích, không nằm trong đồ thị import của `main.ts`; assertion vẫn so khớp chính xác.
- `site`: `npm run check:sync` PASS (20 trang, 13 Markdown, 17 block example); `npm test` 14/14 PASS, gồm kịch bản đổi heading, sửa một dòng block example, sửa câu quy tắc, thêm Markdown chưa map, rule ESLint lạ, quote Tránh sai, phiên bản viết cứng → FAIL đúng file và trang; `npm run build` PASS; Playwright 49/49 PASS (20 trang mở bằng deep link `#/<id>/buoc-2`, không cuộn ngang ở 390px, contrast chữ ≥ 4.5:1 cả Light+/Dark+, phím ← →, cây ARIA, tab, checklist/theme lưu localStorage, tìm không dấu).
- Sửa thử `title: 'Tạo sản phẩm'` trong block `routes.ts` → `check:sync` FAIL tại `routes.md:117` cho BP-04, BP-05, BP-06; khôi phục → PASS.

Còn mở:

- GitHub Pages của repo đã đặt nguồn “GitHub Actions” (kiểm qua API ngày 06/11/2026); workflow `site-pages.yml` deploy lên https://sdcorejs.github.io/sdcorejs-blueprint/ sau khi merge vào `main`. Branch protection của `main` (06/11/2026) bắt buộc check `foundation`, `consumer`, `site` của GitHub Actions trước khi merge; chặn force push và xóa nhánh; admin vẫn có thể bypass.
- Maintainer xác nhận: cấm `item` kể cả biến lặp (`id-denylist`), enum member PascalCase, 4 custom rule ESLint trong `eslint-rules/` của consumer. (24/12/2026: `id-denylist` đã thay bằng `naming-convention`, bốn rule đã có mã nguồn và test.)
- Checklist bàn giao trống ở BP-01, 11–15, 20 vì nguồn không có mục “Nghiệm thu”/“Kiểm tra trước bàn giao” (ui-patterns.md có đoạn `**Nghiệm thu:**` in đậm, không phải heading).
- `spacing-demo.png` gắn nhãn “Ảnh cũ” (p-20); `portal-list.png` có thể đang ẩn inline filter. Nên chụp lại từ `validation/angular-consumer`.
- Các điểm Markdown có vẻ lệch nhau được liệt kê trong mô tả PR; site theo Markdown hiện tại, không tự đổi quy tắc.

## Consumer AOT/browser — 23/10/2026

PR #1 đã merge vào `main` tại `50861ed`; các ghi chú “PR đang mở/giữ nhánh docs” phía dưới là lịch sử. Công việc tiếp theo nằm trên `feat/angular-consumer-validation`.

[Angular consumer](validation/angular-consumer/README.md) giữ kiến trúc đã chốt, trích foundation từ Markdown và thêm Core UI list/detail/create/update, resolver/permission thật, AOT, Angular specs, Playwright cùng CI. README ghi kết quả, command chạy lại, các điểm sửa có regression và giới hạn: chưa có remote micro-frontend runtime/backend thật/drawer/relation dynamic. Không suy rộng subset này thành xác nhận tất cả UI pattern.

## Cập nhật — detail, create/update và side drawer, 23/10/2026

- Đã ghi các bố cục được review vào [UI patterns](angular/ui-patterns.md), đồng bộ [Angular Portal](angular/README.md) và [Project structure](angular/project-structure/README.md). Đây là convention/mã giả, chưa có implementation Angular Core UI.
- Mỗi nhóm Thông tin chung, Liên hệ và ghi chú… dùng `sd-section`; detail có cả `sd-section` chứa `sd-view` và `sd-section` chứa `sd-section-item`, thêm biến thể 360° nhiều tab và detail có workflow.
- Header detail: “Chi tiết <entity> #code”, badge cạnh title, tối đa hai dòng identity; page back ở `headerLeft`. Wording Cập nhật/Chỉnh sửa phải đồng nhất, mẫu dùng Cập nhật. Button thường `sm`; Core 22.3.1 đã mặc định `sm` nên không thêm prop lặp lại.
- Create/update: form gọn, nhiều section dọc, section + `sd-anchor`, chứng từ/table, tabs và steps ngang/dọc. Body có thể giới hạn độ rộng trên màn lớn; mobile vừa khung, ẩn anchor khi chật. Không mặc định chia section chính/phụ thành hai cột; không có nút Hủy thay đổi lặp back. Dùng `sd-inform`/`type="tip"` cho hướng dẫn.
- Dropdown trong table nhập liệu không có dòng mô tả bổ sung dưới control. Metadata tối đa hai dòng vẫn thuộc option bên trong wrapper. Hạn chế custom SCSS áp dụng cho mọi page/drawer/wrapper.
- Drawer có header/body/footer, X của Core và action tại `sdFooterRight`. Detail đơn hàng minh họa Duyệt/Từ chối/Cập nhật, permission riêng bằng `*sdPermission` kết hợp điều kiện trạng thái. Lý do bắt buộc trong mockup từ chối là ví dụ workflow, chưa phải luật toàn cục.
- Detail/update drawer phải kiểm tra quyền và tải entity trước khi mở; method mở drawer không tự chạy route guard/resolver. Dùng `beforeClose`/`requestClose` cho dirty, phân biệt lưu thành công với chỉ đóng, refresh caller khi có thay đổi và giữ ngữ cảnh list; khôi phục focus.
- Source đã đối chiếu: `portal-template` ở `origin/main` commit `24903b5f8653b84030a3c4400559838248e65201`, Core 22.3.1; các link theo commit nằm trong UI patterns. Review tương tác được thực hiện trên mockup, không phải Angular/Core rendering của Blueprint.
- Còn cần chốt: điều hướng sau lưu; UX validation/lỗi API; xác nhận và lý do cho từng loại tác vụ; kết quả bulk/partial failure khi có sử dụng. UI patterns ghi rõ các điểm này còn mở, không tự áp dụng business rule của ví dụ đơn hàng cho mọi entity.
- Kiểm chứng nền tảng chạy lại ngày 23/10: 10 tài liệu Markdown/46 liên kết nội bộ, 13 mẫu TypeScript, 3 SCSS và 5 component fixture; strict type-check, Sass, DI, HTTP và lazy-route boundary PASS. Core UI rendering/AOT/browser của mẫu Angular chưa chạy; các fragment UI không nằm trong 13 mẫu TypeScript này.

## Bổ sung — relation trên màn detail, 23/10/2026

- Đã ghi quy tắc tại [UI patterns](angular/ui-patterns.md) và [Project structure](angular/project-structure/README.md): mỗi entity của feature có pipe `<entity>Detail`, class `<Entity>DetailPipe`, file `pipes/<entity>-detail.pipe.ts`. Ví dụ `@let customer = entity().customerId | customerDetail | async;`; trả object detail, dùng service đúng entity và chia sẻ request/cache. ID rỗng không gọi API; tận dụng relation có sẵn trong response/cache. Entity chính vẫn preload qua resolver; không mặc định preload mọi relation hiển thị. Khi tái sử dụng pipe qua route khác phải cấp service/configuration đúng scope DI.
- Field `null`/`undefined` hiển thị `--` qua Core, giữ `0`/`false`; không hardcode placeholder ở từng page. Core 22.3.1 hiện dùng `EMPTY_STR` qua `sdEmpty`/`sdView`; không có import `SD_STR_EMPTY` trong version đã đối chiếu. Lỗi/thiếu quyền không đổi thành dữ liệu rỗng thành công.
- Service mang tên entity: `<entity>.service.ts`, ví dụ `customer.service.ts`; pipe import `CustomerService` từ file này. Kiểu bất đồng bộ linh động theo consumer: Promise hoặc Observable, không bắt buộc chuyển đổi. Mã giả pipe hiện minh họa Promise; mẫu HTTP nền tảng vẫn minh họa Observable.
- Entity dùng làm lựa chọn ở feature khác cung cấp `<entity>-select`, ví dụ `CustomerSelectComponent` tại `components/customer-select/`. Component sở hữu API qua service entity, filter mặc định, search, custom item/selected template; consumer chỉ truyền model/form và `[filters]` nếu cần. Edit phải tải được ID đã chọn kể cả inactive; tách filter lựa chọn mới khỏi lookup giá trị đã chọn (`SEARCH`/`VALUE` khi dùng Core), giữ model và không biến lỗi lookup thành dữ liệu rỗng. Chi tiết tại UI patterns.
- Option trong `<entity>-select` nên bổ sung thông tin nhận diện phù hợp và không quá hai dòng text. Ví dụ `user-select`: avatar bên cạnh, tên dòng đầu, role dòng phụ. Text dài/nhiều role rút gọn kèm tooltip; badge không đẩy thành dòng thứ ba. Template/metadata do entity select sở hữu, consumer không phải bận tâm.
- `components/` chứa cả select của entity và wrapper dropdown enum/const thực sự sử dụng, ví dụ `product-status-select`, `customer-type-select`. Enum/const/options vẫn ở `<entity>.model.ts`; wrapper import và render. Create/update ưu tiên wrapper, hạn chế `sd-select` trực tiếp hoặc tự gọi API lấy option/lookup; page vẫn sở hữu form, validation và API lưu. Wrapper enum tĩnh không gọi API; wrapper dữ liệu động dùng service entity.
- Phần này chỉ là contract và mã giả dùng pipe/select; chưa triển khai pipe, select, service cache hoặc Angular page. Các kiểm chứng ngày 22/10 bên dưới là kết quả lịch sử.

## Điểm tiếp tục — màn detail, 22/10/2026

- Giữ nhánh `docs/angular-foundation-20261019`. Người dùng đã chốt phần list và yêu cầu commit/push các thay đổi hiện tại; bước thảo luận tiếp theo là màn detail.
- Project structure đã chuyển thành thư mục `angular-portal/project-structure/`; tài liệu routing đổi tên thành `routes.md`. Các liên kết và validator đã theo cấu trúc mới.
- Giữ các quy ước routes/services bên dưới: permission theo consumer, resolve entity bằng service của đúng entity trước detail/update; `detail`, `Req`/`Res`, `<entity>.model.ts`, tác vụ delete/approve/reject nhận một hoặc nhiều phần tử.
- List đơn giản chỉ có TS/HTML, selector `list`, private field/method dùng `#`, utility Core và wrapper `h-full p-8` theo CRM. Không mặc định tạo SCSS, `host.class`, `list-body`, `overflow-hidden`, hoặc khai báo `paginate`/`rowKey` khi chưa cần.
- UI permission dùng `*sdPermission`. Header có một wrapper `headerRight`, utility `d-flex align-items-center gap-8 flex-wrap`, action chính bên phải. Menu có permission riêng; từng action có permission nghiệp vụ, không suy quyền menu bằng OR quyền con.
- [UI patterns](angular/ui-patterns.md) chứa mã giả TS/HTML và contract bố cục list. Mã giả Core paging là biến thể contract, chưa thay thế mẫu HTTP nền tảng chỉ hỗ trợ pageIndex/pageSize/keyword. Chưa có AOT/browser verification cho UI.
- Tham khảo đã đọc: portal-template với @sdcorejs/angular 22.3.1; portal-crm, màn masterdata/product với @sd-angular/core 19.0.0-beta.69. Giữ API/convention của consumer hiện tại, không sao chép import/permission cũ từ CRM.

### Kiểm chứng lại ngày 22/10/2026

- `npm run check` tại `validation/angular-foundation`: PASS, gồm 10 tài liệu Markdown/39 liên kết nội bộ, 13 mẫu TypeScript, 3 mẫu SCSS và 5 component fixture chỉ phục vụ kiểm chứng.
- Strict type-check, Sass, DI scope, HTTP contract và lazy-route boundary: PASS trên trạng thái tài liệu hiện tại.
- Core UI rendering/AOT/browser chưa chạy; sample list là mã giả để chốt convention, không nằm trong 13 mẫu TypeScript được type-check.

## Checkpoint WIP trên Annie — 20/10/2026 UTC

- Giữ nhánh `docs/angular-foundation-20261019`, tiếp tục PR #1. HEAD trước checkpoint: `e27b87a42b190bdb495a8c72b8aeecaddd482e5d`.
- Điểm dừng: đã đổi nhóm tài liệu `angular/` thành `angular-portal/`, làm rõ phạm vi Portal/backoffice và cập nhật liên kết cùng đường dẫn validator. Giữ nguyên các mẫu code nền tảng; đây là bản lưu công việc đang dở để chuyển máy.
- Chưa hoàn tất: implementation Core UI trong UI patterns, HTML diễn giải, phân phối/kích hoạt Blueprint và microfrontend runtime; xem phần tiếp theo bên dưới.
- Kiểm tra checkpoint: 11 tài liệu Markdown, 32 liên kết nội bộ và fence hợp lệ; `node --check validation/angular-foundation/check.mjs` và `git diff --check` PASS. Chưa chạy lại `npm ci` / `npm run check` vì checkout Annie chưa cài dependencies; các kết quả Angular/SCSS/runtime bên dưới thuộc handoff trước.
- Tiếp tục: clone hoặc cập nhật nhánh theo hướng dẫn bên dưới; đọc `angular-portal/README.md`, chạy `npm ci` rồi `npm run check` tại `validation/angular-foundation`, sau đó tiếp tục phần UI patterns theo phản hồi người dùng và API đúng version.

## Repo và branch

> Ghi từ tháng 10/2026, giữ để tra cứu. Nhánh, PR và việc tiếp theo hiện nay nằm ở [Trạng thái hiện tại](#trạng-thái-hiện-tại--27122026).

- Repository: https://github.com/sdcorejs/sdcorejs-blueprint
- Branch đang làm: `docs/angular-foundation-20261019`
- PR hiện tại: https://github.com/sdcorejs/sdcorejs-blueprint/pull/1 — đang mở, chưa merge tại thời điểm bàn giao.
- Commit trước checkpoint WIP trên Annie: `e27b87a42b190bdb495a8c72b8aeecaddd482e5d`.
- Tiếp tục trên branch này và cập nhật cùng PR; không cần tạo lại phần nền tảng.

Máy chưa có checkout:

```sh
git clone --branch docs/angular-foundation-20261019 https://github.com/sdcorejs/sdcorejs-blueprint.git
cd sdcorejs-blueprint
```

Máy đã có repo, sau khi xử lý các thay đổi local đang có:

```sh
git fetch origin
git switch docs/angular-foundation-20261019
git pull --ff-only origin docs/angular-foundation-20261019
```

## Mục tiêu và phạm vi đã chốt

Repo Blueprint độc lập chứa các quy tắc và mẫu triển khai cho SDCoreJS. Blueprint Angular dành cho Portal/backoffice nằm ở thư mục root `angular-portal/`; sau này có nhóm NestJS/React riêng. [angular-portal/README.md](angular/README.md) là mục lục chung; nhóm [Project structure](angular/project-structure/README.md) chứa cấu trúc và các tài liệu nền tảng liên quan, mỗi chủ đề là một file Markdown. UI patterns nằm riêng ở `angular-portal/ui-patterns.md`.

Markdown phục vụ AI/developer; HTML diễn giải trực quan sẽ được làm sau. Chưa chốt cách phân phối/kích hoạt Blueprint trong project, `sdcorejs-agent` hay package `sdcorejs-angular`. Không tự coi Blueprint là một skill đã cài hoặc một tính năng tự động của package.

Người dùng yêu cầu tham khảo thêm `portal-template`. Khi triển khai UI patterns, cần xác định đúng repo/branch `portal-template` và đọc code cùng API Core UI đúng version; chưa có source `portal-template` được đóng gói trong repo này.

## Các quyết định kiến trúc cần giữ

1. **Portal → module → feature.** `src/app` sở hữu shell/navigation/cấu hình triển khai; `src/modules/<module>` tự chứa nghiệp vụ, tài nguyên và test, hướng đến microfrontend. MDM/Product chỉ là tên ví dụ.
2. **Module tích hợp qua public contract.** Công bố routes, `provide<Module>Configuration` và kiểu configuration cần cho consumer. Không import `environment`, `app/shared` hay private source của host/module khác. Phần dùng xuyên module thuộc package/library độc lập.
3. **Configuration và DI có scope.** Token/type nằm trong `configurations/mdm.configuration.ts`; hàm provider nằm ở `provide-mdm-configuration.ts` để tránh vòng import. Mẫu đăng ký configuration/service chung ở route module, service riêng ở route feature. Không mặc định dùng `providedIn: 'root'` hoặc tạo NgModule chỉ để đăng ký provider.
4. **Path không lặp feature.** Dùng `features/product/pages/list`, `detail`, `create`, `update`; tách page theo tác vụ. Drawer nằm ở `components/detail-side-drawer`, `create-side-drawer`, `update-side-drawer`. Không bắt buộc có cả page lẫn drawer cho mỗi tác vụ.
5. **Component nhỏ theo trách nhiệm.** Màn lớn tách phần nhỏ với input/output thực sự cần. Nhập/sửa dùng hậu tố `-form`, chỉ đọc dùng `-view`, ví dụ `general-information-form`/`general-information-view`. Không dùng tên `facts`.
6. **Services theo owner.** Base service ở module; feature có `services/<entity>.service.ts` và `<entity>.model.ts` (ví dụ `product.service.ts`, `product.model.ts`), class theo entity như `ProductService`. Mặc định gom const, enum, type/interface, DTO và Req/Res liên quan vào file model; chỉ tách theo nhóm khi nội dung lớn hoặc trách nhiệm/phạm vi sử dụng riêng rõ ràng, tránh nhiều file nhỏ cho feature ít model. Đọc một bản ghi dùng `detail(id)`; model request/response dùng hậu tố `Req`/`Res`. `delete` nhận một ID hoặc mảng ID; `approve`/`reject` nhận một Req hoặc mảng Req chứa ID và dữ liệu tác vụ của từng bản ghi. Endpoint và response bulk theo consumer; phần bulk mới là mã giả, chưa có HTTP implementation trong mẫu kiểm chứng. Kiểu bất đồng bộ theo consumer (Promise/Observable). Không tạo facade/store hoặc abstraction khi chưa có nhu cầu.
7. **Assets ở module và feature.** Các nhóm được phép: `images`, `icons`, `fonts`, `styles`, `templates`, `documents`; chỉ tạo khi có nội dung. Style riêng đặt cạnh component. Tài nguyên được namespace và nhận base URL qua configuration; SCSS dùng chung không tự rò CSS global.
8. **Test tự chứa theo owner.** Unit/component/service `*.spec.ts` cạnh source; integration phối hợp nhiều phần ở `testing/integration`; `testing/{fixtures,mocks,helpers}` cho support. E2E nghiệp vụ ở module/feature, E2E root dành cho Portal và flow xuyên module. Browser suite dùng `*.e2e-spec.ts`, discovery tách khỏi Angular specs. Không đưa fixture/mock vào production assets hoặc runtime public entry.
9. **Detail/update chuẩn bị entity trước activation.** Kiểm tra quyền vào route theo cơ chế consumer; resolver inject service của đúng entity (ví dụ ProductService), tải theo ID, kiểm tra quyền theo bản ghi nếu có rồi mới kích hoạt page. Không dùng generic API service trực tiếp trong resolver. Lỗi phải chuyển tới flow/trang lỗi tương ứng của consumer. Nếu dùng Core, gán chuỗi quyền trực tiếp vào `data.permission`, dùng guard đã cấu hình ở route cha; với Core 22.3.1, `SdPermissionGuard.canActivateChild` thực thi quyền, còn `canActivate` tải quyền. Contract nằm trong Routes; các block nền tảng chưa triển khai guard/resolver này.
10. **List tối giản theo Core/CRM.** Ưu tiên mặc định, utility và hai file TS/HTML. Không thêm CSS để che overflow. Header actions và menu dùng permission theo quy tắc ở checkpoint 22/10/2026; menu có mã quyền riêng. Chiều cao/scroll là contract cần kiểm chứng ở layout chung, chưa phải UI đã chạy.

Chi tiết chính thức nằm ở [Project structure](angular/project-structure/README.md) và các tài liệu được link từ mục lục của nhóm này.

## Đã hoàn thành

| Tài liệu | Nội dung hiện có |
| --- | --- |
| [Project structure](angular/project-structure/README.md) | Cây thư mục, ownership, naming, public API, assets, spec/integration/E2E |
| [Configuration](angular/project-structure/configuration.md) | Interface/token, `provideMdmConfiguration`, public entry, scope DI |
| [Routes](angular/project-structure/routes.md) | Module/feature routes, host lazy integration, contract quyền/tải entity/chuyển lỗi trước activation; guard/resolver consumer chưa triển khai |
| [Services](angular/project-structure/services.md) | Resource URL, base API, asset service, feature API/DTO |
| [Assets](angular/project-structure/assets.md) | Namespace, static resource/build-copy và SCSS mẫu |
| [Testing](angular/project-structure/testing.md) | Naming, colocated spec, test support, E2E ownership, discovery/tsconfig và output |
| [UI patterns](angular/ui-patterns.md) | Convention/mã giả list, detail/360°, create/update, side drawer, section/value, workflow actions, pipe/select và style; điểm mở về save/validation/bulk. Chưa có implementation Angular/Core browser verification |

Các mẫu code nền tảng nằm trực tiếp trong block Markdown có marker `<!-- example: src/... -->`. Bộ kiểm chứng trích từ đây; không duy trì một bản source mẫu thứ hai.

## Kiểm chứng nền tảng từ handoff trước

[validation/angular-foundation](validation/angular-foundation/README.md) kiểm chứng code mẫu, không phải suite test của ứng dụng mà Blueprint mô tả.

Theo handoff trước, chạy trên Node `24.19.0` (chưa chạy lại trong checkpoint WIP này):

- 10 tài liệu Markdown, 21 liên kết nội bộ: PASS.
- 13 mẫu TypeScript với Angular `22.1.6`/TypeScript `6.0.3`, strict type-check: PASS.
- 3 mẫu SCSS compile bằng Sass: PASS.
- Angular DI với hai module configuration độc lập, scope feature service: PASS.
- HttpClient URL/query/body/error propagation và asset URL: PASS, dùng backend giả lập.
- Lazy-route/public entry/provider boundary: PASS.
- Hai fragment JSON của hướng dẫn testing parse thành công; `git diff --check`: PASS.

Chạy lại trên máy khác:

```sh
cd validation/angular-foundation
npm ci
npm run check
```

Chọn Node phù hợp `engines` trong package.json; dependencies được pin và có lockfile. `generated/` và `dist/` là output được ignore; sửa block Markdown nguồn nếu kiểm tra lỗi.

**Giới hạn:** năm component tối giản (AppComponent và bốn route target) chỉ được sinh làm fixture kiểm chứng. Chưa có Angular AOT template, DOM/Core UI rendering, browser/E2E thực tế, backend thật hoặc runtime microfrontend. Không copy fixture thành UI production hay báo cáo chúng là UI pattern đã hoàn thành. Tài liệu Testing mới mô tả cấu trúc/quy tắc, chưa triển khai runner/suite ứng dụng.

## Phần tiếp theo

> Ghi từ tháng 10/2026, giữ để tra cứu. Nhánh, PR và việc tiếp theo hiện nay nằm ở [Trạng thái hiện tại](#trạng-thái-hiện-tại--27122026).

- Tiếp tục với validation/lỗi API và điều hướng sau lưu; sau đó confirmation và bulk khi cần. Các lựa chọn chưa chốt đã được liệt kê trong UI patterns.
- Giữ các bố cục detail/create/update/drawer và section vừa được review; phát triển mã giả TS/HTML đầy đủ hoặc implementation kiểm chứng theo yêu cầu tiếp theo. Đối chiếu `portal-template` và API Core đúng version trước khi viết, không sao chép quy tắc khác Blueprint chỉ vì demo đang dùng.
- Khi triển khai, kiểm chứng loading/empty/error, validation/save/dirty, permission, responsive, scroll và keyboard/focus trên component Core thật. Các case được mô tả trong UI patterns chưa phải suite đã chạy.
- Khi thêm component mẫu thật, cập nhật boundary của validator: hiện `check.mjs` cố ý báo lỗi nếu component thật trùng route target fixture. Không xóa assertion hoặc giảm kiểm tra chỉ để PASS.
- HTML diễn giải, cơ chế phân phối/kích hoạt Blueprint, tích hợp microfrontend runtime và Blueprint NestJS/React vẫn là phần chưa triển khai.

## Lưu ý cho phiên tiếp theo

Đọc handoff, mục lục Angular Portal và tài liệu liên quan trước khi sửa. Kiểm tra HEAD/PR mới nhất vì trạng thái có thể đã thay đổi sau ngày bàn giao. Báo đúng những kiểm tra thực sự chạy; giữ nguyên ranh giới giữa code nền tảng đã kiểm chứng và UI/browser chưa triển khai.
