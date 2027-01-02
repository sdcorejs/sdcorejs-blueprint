# UI Patterns

Bắt đầu từ [Danh sách sản phẩm](patterns/product-list.md). Mỗi tác vụ có một bộ quy tắc UX. Cùng một mã quy tắc nối cách hiển thị trên từng thiết bị, tiêu chí kiểm tra và vai trò giao diện. Framework và design system chỉ cung cấp cách triển khai.

## Cấu trúc thư mục

~~~text
ui-patterns/
├── README.md
├── patterns/
│   └── product-list.md
├── frameworks/
│   ├── angular.md
│   ├── react.md
│   └── nextjs.md
├── design-systems/
│   ├── material.md
│   ├── ant-design.md
│   └── shadcn-ui.md
└── examples/
    └── product-list/
        ├── angular-material.md
        ├── ng-zorro.md
        ├── material-ui.md
        ├── ant-design-react.md
        └── shadcn-ui.md
~~~

## Đọc theo công việc

| Cần thay đổi | Sửa ở đâu | Phạm vi |
| --- | --- | --- |
| Hành vi khi chuyển desktop sang mobile | [patterns/product-list.md](patterns/product-list.md) | Mô tả một lần ở bảng Quy tắc chuyển đổi. Bảng Vai trò giao diện tham chiếu đúng các mã đó. |
| Trường, sắp xếp mặc định, tác vụ chính | [Tham số của màn](patterns/product-list.md#tham-số-của-màn) | Phần riêng của một màn. Quy tắc chuyển đổi dùng mức ưu tiên và tham số, không gọi tên trường nghiệp vụ. |
| Hành vi mà component phải có | [Yêu cầu của vai trò](patterns/product-list.md#yêu-cầu-của-vai-trò) | Đối chiếu khi chọn hoặc tự dựng component. Không phụ thuộc thư viện. |
| Điều hướng hoặc ranh giới runtime | [Angular](frameworks/angular.md), [React](frameworks/react.md), [Next.js](frameworks/nextjs.md) | Cách ứng dụng cung cấp liên kết cho mọi DS. |
| Component tương ứng với một vai trò | [Ant Design](design-systems/ant-design.md), [Material](design-systems/material.md), [shadcn/ui](design-systems/shadcn-ui.md) | Mỗi thư viện có một bảng dùng lại trên các pattern. |
| Đoạn mã phụ thuộc API thư viện | [examples/product-list/](examples/product-list/) | Đặt cạnh nhau hai block desktop và mobile của một thư viện. Dùng marker `example` với đường dẫn duy nhất. |
| Khai báo khả năng hỗ trợ | [site/page-map.json](../site/page-map.json), mục `uiPatterns` | Khai báo nguồn `file#heading`, thư viện theo runtime và ví dụ có sẵn. Chỉ đăng ký tổ hợp đã có cách triển khai. |

## Truy một quy tắc

Với mã `record`, tra vai trò trong [pattern](patterns/product-list.md#vai-trò-giao-diện), rồi tìm component của vai trò đó trong [Material UI](design-systems/material.md#material-ui) hoặc [Angular Material](design-systems/material.md#angular-material). Với mã `open`, lấy `link` từ framework. Đoạn [Material UI](examples/product-list/material-ui.md) dùng `ItemLink` do host cung cấp. React và Next.js chia sẻ hai block giao diện dù có cách điều hướng khác nhau.

Dùng [Angular Core](../angular/ui-patterns.md#list--bố-cục-chuẩn) khi cần hợp đồng của `sd-table` trong ứng dụng hiện có. Các ví dụ thư viện bên dưới là mã minh họa độc lập. Việc đổi thư viện trong trang xem thử không thay đổi Core, API hoặc dữ liệu của consumer.

## Thêm framework hoặc design system

1. **Framework mới** — Thêm `frameworks/<id>.md` với tên, ghi chú tích hợp và bảng vai trò `link`. Đăng ký `frameworks.<id>`. Nếu dùng được cùng component và hợp đồng liên kết, trỏ `runtime` đến runtime có sẵn như Next.js dùng React. Với runtime mới, chỉ thêm ánh xạ và ví dụ cho các thư viện đã hỗ trợ.
2. **Design system mới** — Thêm `design-systems/<id>.md` với một mục cho mỗi thư viện. Trong `systems.<id>`, nối từng runtime với heading thư viện tương ứng. Tên gói là liên kết đến tài liệu. Mỗi vai trò dùng một dòng. Có thể thêm vai trò mới khi cần.
3. **Mã minh họa** — Đặt ví dụ trong `examples/<pattern>/<library>.md`, khai báo `patterns.<pattern>.examples.<library>`. Nếu chưa có ví dụ, site hiển thị trạng thái thiếu mẫu. Giữ toàn bộ quy tắc UX và cách kiểm tra trong pattern gốc.
4. **Kiểm tra** — Chạy `npm --prefix site run check:sync`, rà thay đổi và chạy `npm --prefix site run sync:accept` để cập nhật dấu nguồn. Chạy lại `npm --prefix site run check` và mở `#/ui-patterns/product-list`. Xem [hướng dẫn site](../site/README.md).

## Thêm pattern

Mỗi pattern có đủ các mục Chọn giao diện, Tham số của màn, Quy tắc chuyển đổi, Trạng thái, Vai trò giao diện và Yêu cầu của vai trò. Bộ đọc báo lỗi khi thiếu mục. Khi có danh sách thứ hai, đối chiếu hai pattern rồi mới tách phần giống nhau thành quy tắc List dùng chung.

Trạng thái hiện tại là đề xuất trên nhánh review. Các bản mô phỏng dùng HTML và CSS trong site. Cần tích hợp và kiểm chứng thư viện thật ở consumer trước khi coi ví dụ là mẫu sản xuất.
