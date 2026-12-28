# Angular consumer — AOT và browser verification

Consumer tối giản cho [Angular Blueprint](../../angular/README.md), bổ sung bằng chứng runtime cho PR #1. Giữ Application → public module → feature → lazy page, configuration ở route module và ProductService ở route feature. Đây là host kiểm chứng, không phải portal nghiệp vụ hoặc backend mẫu.

## Chạy lại

Dùng Node **24.19.0** (xem `.node-version`), Angular **22.1.6**, CLI/build **22.1.7**, Core **22.3.1**, TypeScript **6.0.3**, Playwright **1.63.0**, Vitest **4.1.12**. Dependencies được khóa trong `package-lock.json`; không cần checkout `portal-template` hoặc `sdcorejs-angular` bên cạnh.

```sh
cd validation/angular-consumer
npm ci
npx playwright install chromium
npm run check
```

Linux CI dùng `npx playwright install --with-deps chromium`. `npm run check` chạy type-check E2E, Angular unit/component/router integration trong Chromium, build production AOT với strict templates, kiểm tra graph bundle, rồi Playwright trên chính output production. Browser server bind `127.0.0.1:4317`, tự dừng khi suite kết thúc và không tái sử dụng server cũ.

Các lệnh riêng:

```sh
npm run test
npm run build
npm run test:e2e
```

Luôn build lại sau khi sửa source/Markdown trước khi chạy riêng `test:e2e`. `npm run serve` chỉ phục vụ output đã build; request `/api/*` trả 501 khi không có fixture. HTTP mock chỉ sống trong Playwright/Angular tests, không có dữ liệu fallback trong bundle. Không cần backend, tài khoản hay secret để chạy suite.

## Kiểm tra tương thích Angular

Từ root với Node theo `.node-version`, chạy baseline như trên. Dùng thư mục mới cho stable, không có server chạy ở các cổng kiểm thử. Cài Chromium theo Playwright của từng consumer. Trên Linux CI dùng `npx playwright install --with-deps chromium`.

```sh
npm ci --prefix validation/angular-matrix --include=optional
npm --prefix validation/angular-matrix test
npm --prefix validation/angular-matrix run stable -- ../blueprint-stable
cd ../blueprint-stable
npm --prefix validation/angular-consumer run check
```

[Lượt stable](../angular-matrix/stable.mjs) sao chép source do Git quản lý, bỏ lock của Angular consumer, không mang theo node_modules hay dist. Chạy từ checkout sạch của SHA cần kiểm. Chọn các nhóm đồng phiên bản framework/compiler, CLI/build và CDK/Material/adapter theo thứ tự mới nhất tương thích với Core, Node, npm và peer. Giữ công cụ kiểm thử theo manifest. `selection.json` lưu ngày UTC, nguồn npm, phiên bản chọn và lý do loại. Tạo lock, chạy `npm ci --include=optional --engine-strict --strict-peer-deps`, so bản cài và integrity với registry, kiểm cây bằng `npm ls --all`. Kiểm deprecated cho các gói được chọn trực tiếp, báo riêng cảnh báo từ phụ thuộc bắc cầu. Thiếu metadata hoặc không cài được là lỗi của lượt stable. Không dùng kết quả baseline để thay thế.

Trong từng thư mục, chạy tiếp [kiểm tra NestJS](../nestjs-consumer/README.md) với Next.js, foundation và site theo [workflow](../../.github/workflows/angular-consumer.yml). Giữ nguyên lock vừa tạo ở bản stable. Không chạy hai suite cùng cổng trên một máy. Test gateway so main nhận qua HTTP với main trên đĩa và so phiên bản Angular trong DOM với lock.

Builder có thể xuất `stats.json` hoặc `browser-stats.json`. `prepare:source` đánh dấu đầu lượt. Bộ kiểm đọc đúng một nguồn mới, kiểm main và graph, rồi tiêu thụ dấu đó. Chạy lại toàn bộ `npm run build` khi cần kiểm lại.

Core 22.3.1 nạp catalog đồng bộ, không có `initialize()`. Core 22.3.14 có `initialize(): Promise<void>` ở `@sdcorejs/angular/i18n`. [Host](src/main.ts) đợi API khi có, dùng catalog mặc định. Để đối chứng, trong bản sao cùng lock dùng riêng `src/main.ts` ở commit `b78ae149071b4f0581f4323bc76bc20dd791fa2c` rồi build lại. Chạy `npm --prefix validation/angular-consumer run test:e2e -- -g "cold Product"`. Xem ảnh, tên truy cập, query và focus trong `test-results/`. API danh sách là mock. Đây là biện pháp ở host, chưa chứng minh [Core #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239) đã sửa.

Suite module độc lập: terminal thứ nhất chạy `npm run serve`, terminal thứ hai chạy `npm run test:e2e:module`. Có thể đặt `BASE_URL` để dùng host kiểm chứng tương thích khác. Root config không discover lại module tests trong project Application.

### Gói thử Core 22.3.16

[Blueprint #28](https://github.com/sdcorejs/sdcorejs-blueprint/issues/28) kiểm riêng [tarball do Core #239 cung cấp](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162). Số 22.3.16 chỉ đặt cho gói dry-run. Theo changelog, bản phát hành mang thay đổi này là 22.3.15. Gói dựng từ [814a2337](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d). Không cài vào checkout gốc hay thư mục stable.

Từ một checkout sạch, dùng Node theo `.node-version`. Chạy từng host trong thư mục mới, không dùng lại dist, node_modules hay server. [Script](../angular-matrix/candidate.mjs) kiểm SHA-256 của tarball, manifest và lock ghim tại [lượt thử #24](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/README.md), đối chiếu integrity SHA-512 rồi chép source đã được Git quản lý. Dùng trực tiếp lock đã lọc trường liên hệ của glob, SHA-256 `81ae263ca3222167db4d50673f1f140ebafd8d20aa0d4386d61453271cf08680`. Chỉ bản `default` dùng bootstrap đối chứng từ `b78ae14`.

```sh
# Chạy ở gốc repo, lần đầu với default, lần sau với initializer.
node validation/angular-matrix/candidate.mjs default ../blueprint-default
node validation/angular-matrix/candidate.mjs initializer ../blueprint-initializer

# Chạy tuần tự trong từng bản sao.
cd ../blueprint-default
npm ci --prefix validation/angular-consumer --include=optional --engine-strict --strict-peer-deps
npm --prefix validation/angular-consumer ls --all
(cd validation/angular-consumer && npx playwright install chromium)
npm --prefix validation/angular-consumer run check
npm ci --prefix validation/nestjs-consumer --include=optional
npm ci --prefix validation/nextjs-consumer --include=optional
npm --prefix validation/nextjs-consumer run build
npm --prefix validation/nestjs-consumer run check
npm --prefix validation/nestjs-consumer run test:e2e
```

[CI riêng](../../.github/workflows/angular-candidate.yml) chạy hai host trên hai máy. Kiểm tên main, hash HTTP và lock ở log `Angular served` của từng host. Lưu ảnh và JSON từ `test-results` của Angular và Nest. Để hoàn tác, bỏ hai thư mục thử sau khi lưu kết quả. Không đưa lock hay gói thử vào baseline, stable hoặc nguồn sinh dự án.

Tarball nằm ở nhánh `evidence/239-814a2337` của sdcorejs-angular, manifest và lock nằm ở nhánh `evidence/blueprint-24-core239-814a2337` của repo này. Giữ cả hai nhánh khi workflow còn chạy. Khi 22.3.15 có trên npm và job `stable` đạt với bản đó, gỡ workflow, `candidate.mjs` và mục này.

- [Quy ước kiểm chứng](scripts/core-contract.ts) chọn theo Core đã cài. Bước `prepare:source` sinh một khóa có kiểu literal ở thư mục Product trong `generated/`. Tới 22.3.14 dùng `quickSearch` và native confirm. Từ 22.3.15 dùng `search` và hộp thoại trong trang. [Test](scripts/core-contract.test.mjs) giữ mốc này. TypeScript kiểm khóa này khi cấu hình bảng, lấy snapshot và phục hồi trạng thái. Khi Core đổi tiếp một trong hai điểm này, thêm mốc mới vào file và test.
- Khi điều hướng, hai bộ gốc đợi native confirm. Bản thử kiểm tra role dialog, tên nút, focus và Enter. Đợi lựa chọn xong rồi kiểm URL, lịch sử, nháp, số hộp thoại và số lần ghi. Chạy thêm 10 ca `@route-confirm` trên Pixel 7 ở bản thử. Reload và đóng tab vẫn đi qua `beforeunload` trên desktop. Không đổi adapter của ứng dụng để làm test đạt.
- API Product của Playwright là fixture. Bộ liên ứng dụng dùng NestJS và PostgreSQL nhúng. Báo riêng từng bộ, từng host, từng SHA và kết quả local/CI.

## Nguồn và ownership

| Vị trí | Vai trò |
| --- | --- |
| [scripts/prepare.mjs](scripts/prepare.mjs) | Trích 16 file TypeScript và 3 file SCSS từ Angular cùng 3 file TypeScript dùng chung cho Sales vào `generated/`, sau đó ghép source consumer |
| [src/app/app.routes.ts](src/app/app.routes.ts) | Chỉ import động public entry; mount cùng MDM tại `/alpha` và `/beta` với API/assets khác nhau |
| [src/app/navigation-error.ts](src/app/navigation-error.ts) | Host sở hữu mapping 401/403/404/network/5xx/timeout và URL lỗi; module không import host |
| [src/modules/mdm/features/product/routes.ts](src/modules/mdm/features/product/routes.ts) | Cấp ProductService, Core `canActivateChild`, resolver và lazy pages |
| [src/modules/mdm/features/product/entity.resolver.ts](src/modules/mdm/features/product/entity.resolver.ts) | Gọi đúng ProductService; Observable theo cancellation của Router, timeout 10 giây; từ chối entity rỗng/sai ID |
| `src/**/testing/integration`, `*.spec.ts` | DI hai scope, HTTP, Router thật và component Core; colocated theo owner |
| `src/modules/mdm/**/e2e` | Flow nghiệp vụ; fixtures có state riêng cho mỗi test |
| [src/modules/mdm/e2e/index.ts](src/modules/mdm/e2e/index.ts) | Test-only entry cho Application suite, không export qua runtime module |
| [e2e/specs/navigation.e2e-spec.ts](e2e/specs/navigation.e2e-spec.ts) | Host chuyển giữa hai mount, API/asset isolation |

Chỉ ba entry được ghi đè có chủ đích: `src/main.ts`, `src/app/app.routes.ts`, `src/modules/mdm/features/product/routes.ts`. Configuration, public entry, module routes, resource URL, AssetService, BaseApiService, ProductService và model được lấy nguyên từ Markdown mỗi lần chạy. Script từ chối override khác và kiểm tra số block để báo khi boundary thay đổi. Không sửa hoặc commit `generated/`.

`tsconfig.app.json` loại specs/E2E/support; kiểm tra graph production xác nhận không có test support, không có Angular JIT compiler, không kéo source MDM vào initial graph và có bốn lazy page entry. Assets chỉ copy thư mục documents thật của module, dưới namespace riêng từng mount. Không có test mock trong assets.

## Phạm vi đã kiểm chứng

Kết quả ngày **14/12/2026** trên Linux, Node 24.22.3 và Chromium headless. Route detail dùng `:id`, update dùng `:id/update`.

| Kiểm tra | Bằng chứng |
| --- | --- |
| Angular specs | 13 tests gồm chia sẻ API host tại root giữa hai injector con qua [test cấu hình root](src/modules/mdm/configurations/root-configuration.spec.ts), configuration copy/freeze, root/feature boundary, hai service/asset instance; HTTP và base mapping PagingReq (nhóm filter, false/0, metadata, URL encoding, không mutate); router pending/cancellation/ID reuse/deny-before-fetch; Core input/view |
| AOT | Production build + strict template/injection compilation; graph lazy/no-JIT/test exclusion PASS |
| Playwright | 43 cases gồm Application + MDM desktop và 2 responsive cases trên Pixel 7 emulation |
| Preload | Pending chưa activate; đúng một GET mỗi navigation; reload; list/history; hủy navigation cũ; timeout; ID sai; 401/403/404/network/503 |
| Permission | Core guard thật và `*sdPermission`; quyền detail không cấp update, list-only vẫn thấy mã dạng text một lần nhưng không có hyperlink/create |
| UI | Table quick search OR kết hợp column filter, xóa filter, reset page, sort ASC/DESC giữ qua phân trang, empty/error; mã ở cột đầu là hyperlink mở detail bằng keyboard/click, không có action Edit/Detail trên list; section/view, create/update validation/save failure/retry, code khóa khi update, enum select dùng keyboard, dirty cancel/discard/revert |
| Thoát page create/update | 16 cases trong `unsaved-changes.e2e-spec.ts`: page Back, module navigation, browser Back/Forward cancel/retry, native reload/tab close, pristine/revert và save failure cho cả hai page; các case lưu thành công kiểm tra không còn prompt khi đóng tab |
| Layout | Desktop/mobile không overflow document; paginator trong viewport, table giữ vùng cuộn; screenshot list/form trong test-results |

Playwright bắt mọi `pageerror`; lỗi HTTP được chủ động giả lập là tình huống test. Không gọi test thất bại là pass nhờ retry: `retries: 0`. Report HTML, screenshot và trace khi lỗi đều là output ignored. [CI](../../.github/workflows/angular-consumer.yml) chạy cả foundation lẫn consumer và lưu artifacts.

## Các điểm được xác minh và sửa

- **`headerLeft` thay thế title mặc định của `sd-page`.** Khi chỉ project nút Back, detail mất identity dù đã truyền `[title]`. Consumer ghép Back + identity trong cùng slot; Blueprint đã bổ sung lưu ý, có component/E2E regression.
- **Dùng nguyên PagingReq của Core.** Callback `items` truyền tham số thứ hai vào ProductService; base chung `buildPagingReq` (tên thống nhất với CRM) chuyển sang GET query với pageNumber/pageSize và JSON filters/orders/fields. `pageNumber` bắt đầu từ 0. Không tách keyword rồi bỏ mất filter/sort. Fixture BE chỉ sống trong test, dùng `FilterUtilities.match`; E2E độc lập kiểm tra payload và kết quả render.
- **Sort cần bật ở cả table và cột.** `sort.enable` chưa đủ; cột cần `sortable: true` để Core 22.3.1 render nút sort. E2E kiểm tra ASC/DESC, kết quả và giữ orders qua đổi trang; column filter kết hợp quick search và reset page được kiểm tra riêng.
- **Form Core sở hữu đăng ký control qua `[form]` + `name`.** Consumer dùng FormGroup ban đầu rỗng với type cho các control tùy chọn, không khai lại control cùng tên. Wrapper chỉ chuyển tiếp form/model; page tạo SaveReq tường minh và giữ business code khi update.
- **Dirty theo giá trị.** `registerSdUnsavedChangesForm` dùng `form.dirty` nên còn prompt sau khi gõ rồi hoàn tác. Consumer đăng ký `SdUnsavedChangesService.register` với computed so sánh ba field với baseline. Không sửa semantics của Core; giữ convention Blueprint và regression browser cho revert.
- **Click lặp của Core có throttle 300 ms.** Các test retry/cancel điều khiển đồng hồ Playwright để vượt cửa sổ đó; không sửa button hoặc thêm sleep tùy ý.
- **Test phải đợi dialog kết thúc trước khi bấm lại.** Trace từng tái hiện test chuyển module chạy đồng hồ và bấm lần hai trước khi dialog đầu được dismiss. Test page Back/chuyển module giờ await dialog và navigation cancellation rồi mới chạy clock; không đổi guard để xử lý lỗi đồng bộ test.
- **Mobile table cần độ rộng đọc được.** Screenshot cho thấy cột tên bị ép thành vài ký tự mỗi dòng. Consumer dùng `minWidth` của Core trên cột tên, giữ cuộn ngang trong table; không thêm CSS che overflow.
- **Điều hướng detail trên list qua mã.** Giá trị `product.code` ở cột dữ liệu đầu tiên là link có `href` của route, thay cho nhãn “Chi tiết” riêng. `*sdPermission` bảo vệ link; snapshot quyền sau guard chỉ phục vụ text fallback vì Core 22.3.1 chưa có `sdPermissionElse`. E2E kiểm tra keyboard, mobile click, search/history và list-only không mất/lặp mã.
- **Hủy Back/Forward phải khôi phục history index.** Với mặc định `canceledNavigationResolution: 'replace'`, Back sau một lần hủy có thể bỏ qua trang trước (create về `about:blank`, update về list thay vì detail). Host dùng `withRouterConfig({ canceledNavigationResolution: 'computed' })`; các regression browser Back/Forward cancel/retry đã qua. Đây là cấu hình host; module/feature không tự can thiệp browser history.
- **Core đã bảo vệ native unload từ cùng dirty registry.** Không cần thêm listener ở page. Test reload kích hoạt `window.location.reload()` thật; test đóng tab dùng `page.close({ runBeforeUnload: true })`, kiểm tra dialog `beforeunload` và cả cancel/accept. Test đợi effect đăng ký/gỡ listener sau input bằng kiểm tra `defaultPrevented` rồi mới đóng tab thật; không mock `confirm`/`beforeunload`.

Các lựa chọn riêng của host này: sau lưu đi detail; khi tạo gặp 409, chọn câu hướng dẫn theo `code` như [quy tắc Services](../../angular/project-structure/services.md#feature-api-service); khi sửa gặp 409, giữ draft và mời tải lại trang; khi sửa gặp 412, giữ draft, khóa lưu và tải bản mới để đối chiếu, dùng phiên bản mới khi người sửa chấp nhận; nếu lần tải đó mất kết nối, hết thời gian chờ hoặc gặp 5xx, chỉ thử lại GET; nếu gặp 409, ẩn nút thử lại và mời sao chép rồi tải lại trang; lookup và lưu timeout 10 giây; native confirmation của Core cho dirty. Chúng không đặt mặc định nghiệp vụ mới cho Blueprint.

## Core UI được dùng

| API | Mục đích trong consumer |
| --- | --- |
| `SdPageComponent` | Header và vùng body cho list/detail/form/error |
| `SdButton` | Điều hướng, tạo mới và lưu; mặc định size của Core |
| `SdTable`, `SdTableCellDefDirective` | Danh sách server, PagingReq search/filter/sort/paging và hyperlink trên mã theo quyền |
| `SdSection`, `SdSectionItem`, `SdView` | Nhóm thông tin và giá trị chỉ đọc |
| `SdInput` | Nhập code/name, validation và business identifier khóa khi update |
| `SdSelect` | Enum status bên trong `ProductStatusSelectComponent`; options thuộc model |
| `SdPermissionGuard`, `SdPermissionDirective`, `SdPermissionService` | Thực thi quyền route/action; chọn text fallback cho mã khi thiếu quyền detail |
| `SdUnsavedChangesService`, `sdUnsavedChangesGuard` | Một dirty registry cho route guard và native unload; page sở hữu baseline/dirty, destroy registration khi rời page |

Budget production trong `angular.json` dùng cặp cảnh báo/lỗi cho initial (1 MB / 1,2 MB), từng script (2 MB / 2,5 MB) và style từng component (6 KB / 10 KB). Đây là ngưỡng của consumer mẫu. Script kiểm graph riêng để phát hiện module tải sớm. Test root dùng hai injector mô phỏng, không kiểm chứng UI liên module.

## Giới hạn

Chưa xác minh nhiều Angular runtime, backend bên ngoài, đăng nhập thật, Firefox/WebKit, drawer của Core, relation pipe/cache, select động hoặc mọi fragment UI. Trong bộ thử riêng, Product dùng HTTP mock và Sales dùng HTTP với SQLite cục bộ. Bộ tích hợp NestJS dùng PostgreSQL với phiên giả lập.

Mapping PagingReq đã kiểm tra tại base/HTTP và browser quick search, string column filter, sort, paging. Chưa bao phủ mọi control external/date/range của Core hoặc parser BE thật. JSON query là transport của consumer kiểm chứng; project tích hợp dùng serializer/endpoint của API đã chốt.

Unload được kiểm chứng trên desktop Chromium, không suy từ Pixel 7 emulation rằng đóng ứng dụng mobile luôn có confirm. Browser quản lý nội dung dialog và có thể không phát `beforeunload` khi kill/crash. Workspace tab/route cache nhiều editor đồng thời và host dùng partial `UrlHandlingStrategy` chưa được kiểm chứng; cần scope/close hook tương ứng theo [UI patterns](../../angular/ui-patterns.md#bảo-vệ-thay-đổi-chưa-lưu-trên-page-createupdate).

Quy tắc tối đa ba mục tác vụ và gom từ tác vụ thứ ba khi có hơn ba đã được ghi trong [UI patterns](../../angular/ui-patterns.md). Consumer hiện có ít tác vụ, chưa chạy browser coverage cho `command.children`, `selector.actions.children` hoặc popover detail; các fragment minh họa nhóm không phải bằng chứng AOT/E2E. Bộ quyền được nạp trước activation và giữ ổn định; đổi quyền ngay khi page đang mở chưa nằm trong coverage.

Đã gặp lỗi resolve import Prism của Core khi chạy component specs trong Node/jsdom. Suite dùng browser mode chính thức của Angular/Vitest để chạy Core thật, không mock component hoặc patch `node_modules`. Build còn cảnh báo Sass `if()` deprecated và CommonJS từ dependencies Core; các cảnh báo này không bị tắt. Consumer kiểm chứng correctness và scope, chưa đặt ngân sách performance cho bundle Core.

## Sales và Inventory

[Form và page](../../angular/order-editor.md) dùng HTML gốc với OnPush. Menu mở thẳng Sales. MDM/Product vẫn dùng Core. [order-model.mjs](../order-model.mjs) chỉ trích ba file TypeScript không phụ thuộc framework từ [mô hình đơn](../../react/project-structure/order-editor.md). Không cần React trong build Angular. Entry Sales lazy cấp bộ đăng ký draft của Core ngay tại route.

Playwright chạy server tĩnh với `--sales-fixture` cho [test trình duyệt](e2e/specs/sales.e2e-spec.ts) tại 390 px. Phiên lập và duyệt tách biệt. Mẫu dùng SQLite trong bộ nhớ cho Sales, không đóng gói mã cấp phiên vào bundle. Chạy `node --test ../product-api/*.test.mjs` để kiểm riêng backend và tranh chấp. Host thật phải xác thực và chống CSRF ở biên HTTP. Bộ [E2E liên ứng dụng](../nestjs-consumer/README.md) chạy server với `--sales-nest` để chuyển tiếp Product, quyền và Sales tới NestJS trên loopback và dùng chung PostgreSQL với Next.js.

## Toàn vẹn dữ liệu và phiên

Test thêm khóa nhập trong lúc lưu, chuyển module khi request còn chạy, quyền ghi thiếu DETAIL, đổi phiên giữa lúc nhập và quay về trang đã lọc. Trạng thái bảng tồn tại trong bộ nhớ từng mount, không lưu sau tải lại tài liệu.

Bộ thử giả lập lỗi 504 sau khi đã tạo, thử lại cùng khóa tạo và sửa từ phiên bản cũ. [save-outcome.e2e-spec.ts](src/modules/mdm/features/product/e2e/specs/save-outcome.e2e-spec.ts) kiểm trên cả form tạo và form sửa: 503, 504, mất kết nối và quá 10 giây báo chưa xác nhận, còn 4xx báo không lưu được. Lần gửi lại dùng đúng khóa hoặc phiên bản cũ và không ghi lần thứ hai. Host nhận tín hiệu `auth-change`, bỏ cây route và chạy lại kiểm tra quyền khi mở module. Consumer không triển khai nhà cung cấp đăng nhập. API thật cần hỗ trợ kiểm tra phiên bản nguyên tử và lưu khóa chống ghi trùng. Xem [service](../../angular/project-structure/services.md#feature-api-service).
