# Project structure

Cập nhật ngày 14/12/2026.

## Mục tiêu

Tổ chức ứng dụng Angular theo **Application → Module nghiệp vụ → Feature**. Mỗi module tự chứa code và tài nguyên, có thể được host tích hợp qua public configuration.

## Tài liệu trong nhóm

README này mô tả cây thư mục, ownership, naming và các ranh giới chung. Các chủ đề liên quan được tách thành tài liệu riêng trong cùng thư mục:

| Tài liệu | Khi nào đọc |
| --- | --- |
| [Configuration](configuration.md) | Khai báo token, public provider và scope DI |
| [Routes](routes.md) | Tích hợp module, quyền vào route và tải entity trước khi mở detail/update |
| [Services](services.md) | Service/model chung của module, base mapping PagingReq, service entity, asset URL |
| [Assets](assets.md) | Tài nguyên và CSS/SCSS ở module/feature |
| [Testing](testing.md) | Vị trí spec/integration/E2E, test support và runner discovery |

## Cấu trúc tổng thể

```text
project/
  public/                                  # Tài nguyên thuộc Application
  playwright.config.ts                     # Điều phối E2E của Application/module
  tsconfig.app.json                        # Source ứng dụng, loại test khỏi discovery
  tsconfig.spec.json                       # Unit/component/integration specs
  e2e/                                     # Chỉ các flow thuộc Application hoặc xuyên module
    specs/
      navigation.e2e-spec.ts
      cross-module-flow.e2e-spec.ts
    fixtures/
    page-objects/
    support/
  src/
    main.ts
    styles.scss
    environments/
      environment.ts
      environment.dev.ts
      environment.prod.ts
    app/
      app.component.ts
      app.component.spec.ts
      app.routes.ts
      app.routes.spec.ts
      app.config.ts                        # Tổng hợp provider khi bootstrap
      layouts/
        main/
        website/
        auth/
      pages/
        home/
        login/
        errors/
          forbidden/
          not-found/
          internal-server-error/
          service-unavailable/
      components/                          # UI thuộc Application
      services/                            # Service và model của Application
      configurations/
        layout.configuration.ts
        auth.configuration.ts              # Khi project có auth
        permission.configuration.ts        # Khi project có phân quyền
    modules/
      mdm/                                 # Tên module ví dụ
        index.ts
        routes.ts
        routes.spec.ts
        configurations/
          mdm.configuration.ts             # Interface + InjectionToken
          provide-mdm-configuration.ts     # Public configuration/provider
          provide-mdm-configuration.spec.ts
          api.configuration.ts             # Chỉ khi integration API cần
        services/                          # Service/model dùng chung trong module
          base-api.service.ts
          record-filter.service.ts
          record-filter.model.ts
          asset.service.ts
          asset.service.spec.ts
        components/                        # UI chung trong MDM
          record-filter/
        directives/
        pipes/
        utils/
          resource-url.ts
          resource-url.spec.ts
        guards/
        testing/                           # Test support dùng chung trong MDM
          fixtures/
          mocks/
          helpers/
          integration/                     # Tình huống phối hợp ở scope module
            module-configuration.integration.spec.ts
        e2e/                               # E2E phối hợp các feature trong MDM
          playwright.config.ts             # Cho phép chạy suite module riêng
          specs/
            cross-feature-flow.e2e-spec.ts
          fixtures/
          page-objects/
          support/
        assets/
          images/
          icons/
          fonts/
          styles/
            _index.scss
            _variables.scss
            _mixins.scss
            _utilities.scss
          templates/
          documents/
        features/
          product/
            index.ts                       # Khi có consumer ngoài feature
            routes.ts
            routes.spec.ts
            pages/
              list/
                list.component.ts
                list.component.html
                list.component.spec.ts
              detail/
                detail.component.ts
                components/
                  price-history/           # Chỉ dùng trong Detail
              create/
                create.component.ts
              update/
                update.component.ts
            components/
              product-select/             # Khi Product được chọn ở các màn khác
                product-select.component.ts
                product-select.component.html
              product-status-select/      # Dropdown enum/const Product thực sự sử dụng
                product-status-select.component.ts
                product-status-select.component.html
              detail-side-drawer/
              create-side-drawer/
              update-side-drawer/
              general-information-form/
                general-information-form.component.ts
                general-information-form.component.spec.ts
              general-information-view/
            services/
              product.model.ts
              product.service.ts
              product.service.spec.ts
            pipes/
              product-detail.pipe.ts       # ProductDetailPipe, tên productDetail
            testing/                       # Fixture/mock/helper riêng của Product
              fixtures/
              mocks/
              helpers/
              integration/
                record-flow.integration.spec.ts
            e2e/                           # Flow browser riêng của Product
              specs/
                create.e2e-spec.ts
                update.e2e-spec.ts
                detail.e2e-spec.ts
              fixtures/
              page-objects/
                record.page.ts
              support/
            assets/
              images/
              icons/
              fonts/
              styles/
              templates/
              documents/
```

Cây minh họa các vị trí được phép, không phải scaffold bắt buộc. Các component khác cũng có TS/HTML/SCSS và spec cùng thư mục khi cần. Chỉ thêm test có giá trị xác nhận hành vi; không tạo spec rỗng cho mọi file.

`app.config.ts` ghép provider khi bootstrap. Các file trong `app/configurations/` khai báo chính sách theo từng trách nhiệm. Tạo layout và trang khi cần. Ví dụ `website` phục vụ trang công khai, `main` phục vụ nghiệp vụ. Trang tra cứu đơn hàng công khai vẫn thuộc Sales. Khi tự xây trang lỗi, dùng tên ngữ nghĩa trong `app/pages/errors/` và có thể ánh xạ lần lượt tới `/403`, `/404`, `/500`, `/503`. Đặt wildcard cuối cùng, ưu tiên hiển thị Not Found tại URL gốc. Trang lỗi phải truy cập được khi guard hoặc API của layout chính gặp lỗi.

Tên file, thư mục và segment URL dùng kebab-case. Dùng số nhiều cho nhóm như `pages/`, `services/`, số ít cho feature theo entity như `product-category/`. Giữ tên miền nghiệp vụ tự nhiên như `sales`. Mặc định đặt feature ngang cấp. Có thể nhóm theo nghiệp vụ khi cần phân biệt, ví dụ `receivable/invoice` và `payable/invoice`.

Project đang dùng src/libs giữ cấu trúc hiện hữu nếu chưa có yêu cầu migration. Baseline cho project mới là src/modules.

## Quyền sở hữu

| Vị trí | Trách nhiệm |
| --- | --- |
| app | Bố cục chính, navigation, auth integration, cấu hình triển khai |
| modules/<module> | Nghiệp vụ, tài nguyên, public entry, configuration và routes |
| features/<feature> | Một entity hoặc nhóm tác vụ nghiệp vụ; không bắt buộc tương ứng một bảng database |
| pages | Container có route; điều phối ID, tải/lưu, navigation |
| components trong feature | Thành phần thuộc feature, bao gồm drawer và các phần form/view |
| services/assets/... cấp module | Dùng chung cho các feature của module |
| services/assets/... cấp feature | Thuộc nghiệp vụ của feature |
| *.spec.ts cạnh source | Unit/component/service spec của phần code tương ứng |
| testing | Fixture/mock/helper và integration spec trong phạm vi module/feature |
| e2e trong module/feature | Flow browser thuộc nghiệp vụ module/feature đó |
| e2e ở root | Navigation/shell và flow tích hợp xuyên module của Application |

**Chọn phạm vi nhỏ nhất sở hữu hành vi.** Khi có thêm nơi sử dụng, xét ai quyết định thay đổi và các dependency cần thiết. Số lần import không tự quyết định vị trí.

| Tình huống | Nơi đặt và lý do |
| --- | --- |
| Lịch sử giá chỉ xuất hiện trên Detail | `features/product/pages/detail/components/price-history/`. Khi nhiều page Product cùng dùng, chuyển vào `features/product/components/`. |
| Product và Customer cùng dùng bộ lọc bản ghi MDM | Đặt UI tại `modules/mdm/components/record-filter/`, service và model tại `modules/mdm/services/record-filter.service.ts` và `record-filter.model.ts`. Không tạo `mdm/shared/` hay `mdm/core/`. |
| Sales dùng bộ chọn khách hàng | Giữ `CustomerSelectComponent`, service và DTO ở feature Customer vì Customer quyết định cách tra cứu. Công bố đúng phần Sales dùng qua public entry và bảo đảm provider hoạt động khi mở Sales trước. |
| Header hoặc phiên đăng nhập thuộc ứng dụng | Ưu tiên `app/components/` hoặc `app/services/`. Service có scope root vẫn có thể thuộc một feature. |
| Nhiều module cần cùng tiện ích độc lập nghiệp vụ | Kiểm tra thư viện sẵn có trước. Nếu phải phát triển chung, đặt trong package/library có public contract, test và người chịu trách nhiệm rõ ràng. |

**Khi nào dùng `shared/` và `core/`?** Không tạo sẵn hai thư mục này ở bất kỳ cấp nào. Nếu cần, đặt tại `src/app/shared/` hoặc `src/app/core/` và giới hạn trong Application.

- `shared/` chỉ nên dùng khi ứng dụng có một nhóm thành phần độc lập nghiệp vụ được nhiều phần của chính ứng dụng tái sử dụng, có ranh giới rõ hơn so với đặt trực tiếp tại `components/`, `pipes/` hay `utils/`. Ví dụ một bộ hiển thị trạng thái rỗng gồm component, pipe và directive cho nhiều layout. Không phụ thuộc ngược vào feature, API nghiệp vụ, session hoặc state toàn cục. Nếu chỉ có một component, đặt ở `app/components/`.
- `core/` chỉ nên dùng khi cần gom hạ tầng khởi tạo và vận hành toàn ứng dụng có vòng đời, cấu hình và điểm đăng ký chung, ví dụ nhóm khôi phục phiên, interceptor xác thực và xử lý hết phiên. Đăng ký một lần ở bootstrap. Không đưa DTO, UI chung hay service nghiệp vụ vào đây chỉ vì có `providedIn: 'root'`. Thư mục này khác với thư viện SDCoreJS Core UI.
- Module nghiệp vụ không được import `shared/` hoặc `core/` của Application. Với dự án hiện hữu, giữ cấu trúc hợp lệ và chuyển dần phần sai phạm vi khi sửa chức năng. Nếu không thể nêu rõ consumer, chủ sở hữu và hướng phụ thuộc, ưu tiên thư mục theo trách nhiệm ở cấp gần nhất.

## Tên và trách nhiệm UI

Tên feature đã có trong đường dẫn, không lặp lại trong tên thư mục/file UI chỉ dùng nội bộ. Ví dụ product/pages/list/list.component.ts. Component được công bố để consumer khác sử dụng mang tên rõ entity, ví dụ `customer-select`; model/service/pipe dùng tên entity theo quy ước bên dưới.

- Page tách list, detail, create, update để AI dễ xác định phạm vi.
- Drawer tách detail-side-drawer, create-side-drawer, update-side-drawer.
- Không bắt buộc tạo đủ page và drawer cho cùng tác vụ.
- Component nhập/sửa có hậu tố -form; component chỉ đọc có hậu tố -view.
- Không dùng tên facts trong Blueprint này.
- Màn lớn tách component theo nhóm thông tin/tác vụ, kể cả chỉ có một consumer.
- Create/update có thể dùng chung component -form; không copy toàn bộ form.
- Component con khai báo input/output mà phần cha thực sự cần. Page/drawer điều phối tải/lưu/điều hướng.
- Các nhóm thông tin dùng `sd-section`; detail dùng `sd-view` hoặc các hàng `sd-section-item` bên trong. Đây là bố cục UI, không yêu cầu tạo một component/file cho mỗi section.
- Button thông thường `sm`, title detail có chữ “Chi tiết” và badge trạng thái cạnh title; identity tối đa hai dòng. Page back ở `headerLeft`, drawer đóng bằng X; không lặp action Hủy/Đóng.
- Drawer detail/update mở bằng method phải kiểm tra quyền và chuẩn bị entity tương đương route trước khi mở; không tự được bảo vệ bởi guard/resolver của route. Close guard, output kết quả và việc refresh caller theo UI patterns.

Implementation có Core UI của các page/drawer nằm ở [UI patterns](../ui-patterns.md). Tài liệu cấu trúc không chứa mẫu giao diện đó.

## Service và model

- Base service đặt tại services cấp module và đặt tên theo trách nhiệm: base-api.service.ts, không tạo một BaseService chứa mọi thứ.
- `services` cấp module chứa cả model/contract và service dùng chung giữa các feature trong module. Model chung đặt cạnh service liên quan; entity model vẫn do feature sở hữu.
- Request danh sách dùng `PagingReq<T>` và response dùng `PagingRes<T>` của `@sdcorejs/utils/models`. Core chuyển filter UI sang PagingReq; base API service có hàm mapping sang request BE dùng chung. Không bỏ filter/sort hoặc viết lại utility Core ở từng feature; xem [Services](services.md#core-filters--pagingreq--http-request).
- Mặc định đặt service và model trong `features/<feature>/services/`. Feature nhỏ có thể đặt cặp file này ngay cạnh `routes.ts`, không duy trì hai bản. File `<entity>.service.ts` export class theo entity, ví dụ `product.service.ts` / `ProductService`, `customer.service.ts` / `CustomerService`.
- Model/DTO cho service đặt cạnh service và mang tên `<entity>.model.ts`, ví dụ product.model.ts; request/response dùng hậu tố Req/Res, entity giữ tên ProductDto.
- Const, enum và các type/interface liên quan của feature mặc định đặt chung trong file model. Chỉ tách theo nhóm khi nội dung lớn hoặc trách nhiệm/phạm vi sử dụng khác biệt rõ; tránh chia nhiều file nhỏ cho một feature có ít model.
- Hàm dùng list/detail/create/update/delete và tên tác vụ approve/reject khi có. delete nhận một ID hoặc mảng ID; approve/reject nhận một Req hoặc mảng Req. Chi tiết ở [Services](services.md).
- Type chỉ dùng bởi một component đặt cạnh component đó; chỉ tách file khi đủ nội dung.
- Không mặc định tạo facade/store hoặc bắt mọi service kế thừa base.
- Không nhân bản helper/API client mà Core hoặc dependency hiện hữu đã cung cấp.

resource-url trong ví dụ có hai consumer thực: base API service và asset service. Nếu project đã có helper tương thích thì dùng helper đó.

## Pipe detail của entity

- Mỗi entity của feature có pipe detail để các view dùng thống nhất: `<entity>Detail` trong template, `<Entity>DetailPipe` cho class và `pipes/<entity>-detail.pipe.ts` cho file. Ví dụ `customerDetail`, `CustomerDetailPipe`, `features/customer/pipes/customer-detail.pipe.ts`.
- Pipe nhận ID, trả object detail có kiểu của entity qua `Promise` hoặc `Observable` theo contract service của consumer, dùng cùng `async`; không bắt buộc chuyển đổi giữa hai kiểu. Implementation khai báo kiểu cụ thể phù hợp, không bắt buộc union cả hai. Không giới hạn kết quả thành tên; view chọn field cần hiển thị. ID rỗng không gọi API và cho kết quả `null`.
- Pipe gọi service của đúng entity; service sở hữu API/cache và chia sẻ request. Pipe thuộc feature sở hữu entity, được tái sử dụng qua public entry khi có consumer bên ngoài; không nhân bản ở các feature tham chiếu.
- Consumer phải cấp service/configuration trong chuỗi injector nơi pipe chạy. Nếu dùng qua nhiều route, chọn scope chung/public provider phù hợp; không dựa vào provider của route sibling hoặc tự dùng `providedIn: 'root'`.
- Quy tắc render relation, giá trị rỗng và mã giả HTML nằm ở [UI patterns](../ui-patterns.md).

## Select của entity và enum/const

- Khi entity được chọn ở các feature khác, feature sở hữu entity cung cấp component `<entity>-select`. Ví dụ selector `customer-select`, class `CustomerSelectComponent`, file `features/customer/components/customer-select/customer-select.component.ts` và `.html`. Chỉ thêm SCSS khi utility Core chưa đáp ứng.
- Component bọc select của Core, sở hữu việc gọi service entity, search/load option, filter mặc định và cách render item/giá trị đã chọn. Consumer như Order chỉ truyền model/form và điều kiện bổ sung; không tự tải danh sách customer hoặc copy option template.
- Option nên có thêm thông tin nhận diện khi phù hợp, tối đa hai dòng text; ví dụ `user-select` có avatar bên cạnh, tên ở dòng đầu và role ở dòng phụ. Avatar/badge không tạo dòng thứ ba; text dài rút gọn kèm tooltip. Entity sở hữu template này, consumer không phải cấu hình lại.
- Select trong table nhập liệu giữ giá trị đã chọn gọn trong control, không render thêm mô tả bên dưới; metadata có thể nằm trong option khi mở dropdown.
- Public binding gồm `[(model)]`, `[form]` và `[filters]` khi cần; các input như `name`, `disabled`, `required`, `viewed`, `multiple` theo nhu cầu và contract Core của consumer. Model mặc định mang ID (hoặc mảng ID khi hỗ trợ multiple), không bắt consumer quản lý object option.
- Filter chọn mới và việc tải giá trị đã chọn có mục đích khác nhau. Khi edit, phải hiển thị được entity inactive đã chọn; không tự xóa model chỉ vì entity không còn trong kết quả tìm kiếm hoặc không khớp filter lựa chọn mới. Chi tiết ở [UI patterns](../ui-patterns.md).
- Export component qua public entry phù hợp; dùng service/configuration đúng scope như pipe detail, không phụ thuộc việc route Customer đã được mở trước đó.
- `components/` cũng chứa wrapper cho dropdown enum/const thuộc feature, ví dụ `product-status-select`, `customer-type-select`, `order-status-select`. Tên selector/file/class thể hiện entity và trường/nghĩa nghiệp vụ, ví dụ `ProductStatusSelectComponent` tại `components/product-status-select/`. Tạo khi dropdown thực sự được dùng, không sinh wrapper rỗng cho mọi enum.
- Enum/const và option metadata vẫn đặt trong `<entity>.model.ts` theo convention model. Wrapper import nguồn này, sở hữu label, option template và binding Core; không nhân bản options trong page hoặc chuyển định nghĩa enum sang component.
- Create/update ưu tiên dùng wrapper đã chuẩn bị, hạn chế `sd-select` trực tiếp và API lấy option/lookup trong page. Page sở hữu form, validation nghiệp vụ và tác vụ create/update; wrapper sở hữu nguồn dữ liệu dropdown. Enum/const tĩnh dùng options sẵn có, không gọi API; dropdown động tải qua service đúng entity.

## Public API và configuration

Module `index.ts` công bố routes, `provide<Module>Configuration` và kiểu cấu hình cần cho tích hợp. Feature có consumer bên ngoài dùng `index.ts` riêng, chỉ export tên thực sự cần như `CustomerSelectComponent` và `export type { CustomerDto }`. Không tự re-export mọi feature ở module, không export page nội bộ hoặc tạo entry rỗng.

Trong cùng feature dùng relative import trực tiếp để tránh vòng qua chính `index.ts`. Khi dùng feature khác, import public entry như `@modules/mdm/features/customer`, không truy cập file nội bộ. Dùng `import type` cho kiểu. Với tsconfig ở root, ánh xạ `@modules/*` tới `./src/modules/*` và `@app/*` tới `./src/app/*`. Alias chỉ giúp phân giải đường dẫn. Kiểm tra ranh giới import khi review hoặc bằng lint.

Token và kiểu cấu hình nằm trong mdm.configuration.ts. Hàm provideMdmConfiguration nằm cạnh đó trong file riêng để có thể đăng ký service chung mà không tạo vòng import token → service → token.

Module không đọc environment của Application. Application cấp giá trị qua configuration.

Với một host dùng chung và service không có state riêng, có thể đăng ký cấu hình và service tại root. [Mẫu nhiều host](configuration.md#provider-scope) đặt configuration/service chung tại environment injector của route biên module; feature service được cung cấp tại route biên feature. Service và configuration phải nằm trong chuỗi injector hợp lệ. Không tự đặt mọi service providedIn root.

Drawer tạo động phải nhận injector/environment injector thích hợp của module khi integration API yêu cầu. Cách mở drawer cụ thể thuộc UI patterns.

Route detail/update có ID phải kiểm tra quyền và tải entity trước khi kích hoạt page. Lỗi tải hoặc thiếu quyền chuyển tới flow/trang lỗi tương ứng của consumer. Page nhận entity đã tải để khởi tạo view/form; xem contract trong Routes.

Xem [Configuration](configuration.md) và [Routes](routes.md).

## Assets và style

Cả module và feature được có assets với images, icons, fonts, styles, templates, documents. Chỉ tạo nhóm có tài nguyên thực.

- Ưu tiên utility Core. Chỉ tạo *.component.scss khi cần style riêng mà utility chưa đáp ứng; list đơn giản mặc định chỉ có TS/HTML. Detail, create/update, drawer và wrapper cũng không mặc định có SCSS hoặc `styleUrl`.
- assets/styles chứa phần dùng chung trong scope.
- Biến/mixin không tự phát sinh CSS; utility có namespace/scope rõ.
- Tài nguyên được xuất bản với namespace module/feature.
- File tĩnh được copy theo build config; SCSS được compile/import, không copy mù assets/**.

Xem [Assets](assets.md).

## Test và test support

- Unit/component/service spec nằm cạnh source: list.component.spec.ts, product.service.spec.ts, provide-mdm-configuration.spec.ts.
- Integration test một phần code đặt cạnh phần đó với hậu tố .integration.spec.ts; kịch bản phối hợp nhiều phần đặt trong testing/integration của owner gần nhất.
- E2E dùng hậu tố .e2e-spec.ts và nằm trong e2e/specs của feature/module/Application sở hữu flow.
- Module tự chứa test nghiệp vụ và test support; không import fixture/page object riêng của Application hoặc module khác.
- Feature test support nằm trong feature/testing hoặc feature/e2e. Khi nhiều feature thật sự dùng chung, chuyển lên scope module.
- testing/fixtures là dữ liệu/builder test; e2e/fixtures có thể chứa Playwright fixture và dữ liệu cho suite.
- Không đưa test fixture/mock vào assets hay public entry runtime.
- Runner discovery và tsconfig phải tách Angular spec với Playwright E2E. Không gom mọi .spec.ts vào Playwright.
- coverage, test-results, playwright-report, blob-report và auth state sinh ra là output, không phải source.
- validation/angular-foundation trong repo Blueprint chỉ kiểm chứng code mẫu; không thay thế bộ test của ứng dụng được Blueprint mô tả.

Chi tiết naming, vị trí config, discovery và output: [Testing](testing.md).

## Kiểm tra trước bàn giao

- [ ] Component, service và model nằm đúng cấp sở hữu. Nếu có `shared/` hoặc `core/`, giải thích được consumer, vòng đời và hướng phụ thuộc.
- [ ] Module không import source riêng của host/module khác.
- [ ] Public entry không export page/component/service private.
- [ ] Route và service resolve được configuration tại đúng scope.
- [ ] Detail/update chỉ được kích hoạt sau khi kiểm tra quyền và tải entity thành công; lỗi chuyển đúng trang/flow của consumer.
- [ ] Page/drawer/component đúng vị trí và không lặp tên feature trong path.
- [ ] Assets có namespace, styles không rò scope.
- [ ] Không có thư mục rỗng hoặc abstraction chưa có consumer.
- [ ] Spec/E2E và test support đúng owner; module không phụ thuộc test nội bộ của host.
- [ ] Angular spec và Playwright E2E được discover riêng; output không vào source/bundle.
