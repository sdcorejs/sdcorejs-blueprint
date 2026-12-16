# Angular Blueprint

## Phạm vi

Blueprint tổ chức ứng dụng Angular theo Application → Module nghiệp vụ → Feature. Một ứng dụng có thể phục vụ cả website công khai và portal/backoffice. Các ví dụ Core UI và phân quyền áp dụng khi dự án dùng các contract tương ứng. Module tích hợp với Application qua public entry, routes và configuration, không phụ thuộc source riêng của host.

MDM/Product chỉ là ví dụ. Quy ước này không tự động tạo cơ chế remote loading, federation hoặc deploy độc lập; phần tích hợp runtime sẽ được đặc tả riêng.

## Đọc theo công việc

| Tài liệu | Khi nào đọc |
| --- | --- |
| [Project structure](project-structure/README.md) | Cấu trúc project/module/feature và các chủ đề configuration, routes, services, assets, testing |
| [UI patterns](ui-patterns.md) | Page/drawer và component nghiệp vụ có sử dụng Core UI |
| [Quy ước code](conventions/naming.md) | Đặt tên ([naming](conventions/naming.md)), [signals](conventions/signals.md), [phân quyền](conventions/permission.md), [accessibility](conventions/accessibility.md), [ESLint](conventions/eslint.md). Bản nháp, chờ review |

Trước khi viết code: đọc [Project structure](project-structure/README.md), sau đó chọn tài liệu liên quan từ mục lục của nhóm này. Không suy API Core UI từ tên component hoặc từ ví dụ Angular thuần.

Xem [đơn hàng nhiều bước](order-editor.md) khi kết hợp MDM, Inventory và Sales.

## AI review và áp dụng cho consumer

Dùng [mẫu AGENTS.md](AGENTS.template.md) cho ứng dụng mới hoặc ghép phần cần thiết vào hướng dẫn đang có. Đổi `docs/blueprint/` theo vị trí bản Blueprint đã chọn và ghi lại tag hoặc commit. Không ghi đè hướng dẫn của dự án.

Consumer là dự án Angular đang được review hoặc sửa. Bắt đầu ở repo của dự án đó. Dùng Markdown của Blueprint tại phiên bản dự án chọn và ghi lại commit hoặc tag nếu có. Đọc `AGENTS.md` của consumer, phạm vi yêu cầu và các quyết định kiến trúc đã chốt. Đừng mang quy trình cập nhật website và handoff của repo Blueprint sang consumer.

### Review

1. Khi chỉ được yêu cầu review, giữ nguyên source. Xác định diff hoặc chức năng cần xem, người dùng bị ảnh hưởng và hành vi mong đợi. Đọc cả nơi gọi, file triển khai và test liên quan.
2. Kiểm tra `package.json`, lockfile, cấu hình build, alias và scripts. Xác định phiên bản Angular, TypeScript và Core UI thực sự dùng. Nếu thiếu dữ liệu, nêu giới hạn. Chỉ áp dụng quy tắc Core khi consumer có contract tương ứng.
3. Tra [mục lục theo công việc](#đọc-theo-công-việc). Phân biệt MUST trong phạm vi đã áp dụng, SHOULD có thể có ngoại lệ hợp lý, MAY tùy chọn và quy ước còn là bản nháp. Khi khác với quyết định của consumer, nêu xung đột và tác động. Không coi khác tên thư mục hay khác ví dụ là lỗi mặc định.
4. Lần theo luồng thực tế. Với code dùng lại, kiểm tra [phạm vi sở hữu](project-structure/README.md#quyền-sở-hữu), public entry và [injector](project-structure/configuration.md#provider-scope). Với [route](project-structure/routes.md), kiểm tra truy cập trực tiếp, quyền, resolver, lỗi và rời form có thay đổi. Với UI, kiểm tra bàn phím, màn hình nhỏ và trạng thái tải. Khi đổi import hoặc provider, kiểm tra cả bundle production.
5. Báo phát hiện theo mức ảnh hưởng. Mỗi phát hiện cần có `file:dòng` của consumer, bằng chứng hoặc cách tái hiện, hậu quả, đường dẫn Markdown kèm heading, cách sửa tối thiểu và cách kiểm tra lại. Tách lỗi đã xác nhận khỏi giả định, đề xuất và phần chưa kiểm chứng. Nếu không thấy lỗi, ghi phạm vi đã xem và rủi ro còn lại.

Ví dụ, khi Sales dùng bộ chọn Customer, hãy mở thẳng trang tạo Order trong phiên mới. Nếu service chỉ được cấp ở route Customer, kiểm tra injector của Sales và lỗi thực tế trước khi kết luận. Việc hai module cùng dùng bộ chọn chưa đủ lý do để chuyển nó vào `shared/`.

### Áp dụng

- Khi được giao triển khai, sửa đúng phạm vi trong consumer. Giữ các contract đang được sử dụng và thay đổi chưa commit của người khác. Ưu tiên sửa nhỏ, theo cấu trúc đang hoạt động. Nếu phải đổi URL hoặc public API, kiểm tra consumer phụ thuộc và đề xuất cách chuyển đổi tương thích. Không tự nâng phiên bản, thay framework hoặc di chuyển toàn repo.
- Thêm hoặc cập nhật test cho hành vi bị ảnh hưởng. Dùng package manager và lệnh có thật trong scripts hoặc CI của consumer. Chọn lint, type-check, unit, integration, build, E2E và kiểm tra bundle theo rủi ro. Không nới assertion để đạt kiểm tra.
- Đọc lại diff và báo file đã đổi, lý do, kết quả từng lệnh đã chạy, phần chưa chạy và nguyên nhân. Kết quả từ `validation/` của Blueprint chỉ chứng minh phạm vi mẫu. Không dùng kết quả đó để kết luận consumer đã đạt.

## Quy tắc chung

- Module sở hữu toàn bộ code nghiệp vụ, tài nguyên và test nghiệp vụ của mình.
- Module không import environment, app/shared hoặc app/core của Application hoặc private file của module khác.
- Tái sử dụng Core UI và dependency đã khai báo; để dùng lại nghiệp vụ, đi qua public API của chủ sở hữu. Xem [cách chọn nơi đặt code và ngoại lệ shared/core](project-structure/README.md#quyền-sở-hữu).
- Mỗi page/drawer phục vụ một tác vụ cụ thể. Màn lớn chia component theo trách nhiệm, có input/output cần thiết.
- Tạo thư mục/file khi có nội dung và consumer thực tế.
- Ưu tiên mặc định và utility của Core; chỉ khai báo cấu hình hoặc custom style khi có nhu cầu cụ thể. Màn list đơn giản chỉ cần TS/HTML, không mặc định tạo SCSS.
- Nhóm thông tin/form dùng `sd-section`; detail có thể dùng `sd-view` hoặc `sd-section-item` bên trong. Button thường dùng `sm`, giữ default khi Core đã cung cấp. Header detail có trạng thái cạnh title và tối đa hai dòng.
- List/detail có tối đa ba mục tác vụ cấp ngoài theo scope. Khi có hơn ba, giữ hai tác vụ ưu tiên và gom từ tác vụ thứ ba vào `children`; detail dùng Action Popover của `SdButton`. List không có action Edit/Detail; hyperlink trên mã/tên ở cột dữ liệu đầu tiên mở detail. Xem quy tắc đầy đủ trong UI patterns.
- Page dùng back ở `headerLeft`, drawer dùng X của Core; không thêm nút Hủy/Đóng lặp lại. Drawer có action nghiệp vụ ở footer và bảo vệ draft qua close guard. Các bố cục, save flow và điểm còn cần chốt nằm trong UI patterns.
- Page create/update có thay đổi chưa lưu phải confirm khi rời trang: Quay lại, điều hướng ứng dụng, Back/Forward, reload hoặc đóng tab. Hủy giữ nguyên draft; đồng ý thoát mới bỏ thay đổi. Dùng chung registry/guard của Core; hộp thoại khi unload do trình duyệt quản lý. Xem [bảo vệ thay đổi chưa lưu](ui-patterns.md#bảo-vệ-thay-đổi-chưa-lưu-trên-page-createupdate).
- Private field/method dùng cú pháp `#`. Component chỉ dùng làm route page có thể dùng selector ngắn như `list`.
- Permission trong template dùng `*sdPermission` với chuỗi quyền; không gọi `permission.hasPermission(...)` trong biểu thức render. Event handler vẫn gọi qua `(click)` hoặc event tương ứng.
- MUST là yêu cầu của Blueprint trong phạm vi đã áp dụng; SHOULD là mặc định có thể thay đổi với lý do rõ.

## Code mẫu và kiểm chứng

Mẫu nền tảng dùng Angular 22.1.6/TypeScript 6.0.3 làm baseline kiểm tra; đây không phải yêu cầu mọi project phải nâng cấp lên đúng phiên bản đó.

Code được đặt trong các block có nhãn đường dẫn. [Bộ kiểm chứng nền tảng](../validation/angular-foundation/README.md) trích các block trực tiếp, type-check cùng Angular thật và kiểm tra DI/HTTP; route target trong bộ này vẫn là fixture tối giản. [Angular consumer](../validation/angular-consumer/README.md) bổ sung UI list/detail/create/update dùng Core thật, AOT, router integration và Playwright; README của consumer nêu tập con đã chạy và giới hạn.

Không có mẫu Core UI list/detail/form/drawer được tuyên bố hoàn thành ở phần nền tảng này.
