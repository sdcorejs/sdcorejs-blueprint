# Phân quyền: G/C/A và phạm vi dữ liệu

Trạng thái: bản nháp, chờ review. Bổ sung cho [Permission theo consumer](../project-structure/routes.md#permission-theo-consumer) và quy tắc `*sdPermission` trong [UI patterns](../ui-patterns.md#quy-tắc-ui-dùng-chung).

## Mã quyền

Mẫu `<MODULE>_<ENTITY>_<TYPE>_<ACTION>`, viết UPPER_SNAKE_CASE.

| TYPE | Vai trò | Nơi kiểm tra |
| --- | --- | --- |
| C | Quyền frontend | Menu, route, action trên UI |
| A | Quyền backend | API |
| G | Nhóm nghiệp vụ | Lựa chọn gán vào Role trên UI của end user |

```text
Role: Nhân viên kinh doanh
└── Tạo sản phẩm           MDM_PRODUCT_G_CREATE
    ├── Quyền FE           MDM_PRODUCT_C_CREATE
    └── Quyền BE           MDM_PRODUCT_A_CREATE
```

## Quy tắc

- Mã quyền của feature đặt trong `<entity>.model.ts`, ví dụ `ProductPermission.Create` mang giá trị `MDM_PRODUCT_C_CREATE`. Nếu nhóm quyền lớn, tách `<entity>.permission.ts` trong feature. Không gom danh mục mã vào configuration toàn ứng dụng.
- Không dùng quyền A để quyết định hiển thị UI hoặc điều hướng. Backend luôn kiểm quyền API và phạm vi dữ liệu độc lập.

- Role editor của end user chỉ hiển thị nhóm G bằng nhãn nghiệp vụ, không hiển thị riêng FE/BE.
- Tập quyền hiệu lực là hợp các quyền của mọi nhóm còn gán. Bỏ một nhóm không xóa quyền mà nhóm khác còn cấp.
- Không suy mã C/A bằng cách thay ký tự trong mã G; một nhóm có thể chứa nhiều quyền.
- UI dùng `*sdPermission` với chuỗi quyền C; không gọi `permission.hasPermission(...)` trong biểu thức render.
- Route khai báo `data.permission`; kiểm tra bằng `canActivateChild: [SdPermissionGuard]` ở route cha. Detail và update đánh giá riêng.
- Backend kiểm A với principal đã xác thực, không tin danh sách quyền do browser gửi.

## Phạm vi dữ liệu

Có quyền action không đồng nghĩa xem được mọi bản ghi. Server kiểm cả quyền action và quan hệ giữa user với bản ghi cho list lẫn detail.

```text
allowed = hasPermission(user, 'MDM_PRODUCT_A_DETAIL')
  && (record.ownerId === user.id || hasActiveAssignment(user.id, record.id))
```

- Assignment gắn với user, bản ghi cụ thể và trạng thái còn hiệu lực.
- Không lưu quyền toàn cục từ một task riêng; assignment hết hạn phải được thu hồi theo dữ liệu server.
- Chỉ lọc list ở frontend vẫn lộ dữ liệu qua API/detail.

Khi đổi tài khoản hoặc tenant, host giải quyết bản nháp trước khi đổi phiên, bỏ cây route, khởi tạo lại provider quyền và báo cho các tab cùng origin bằng `BroadcastChannel`. Consumer kiểm thử nhận tín hiệu `auth-change` hoặc khôi phục từ bfcache rồi mở lại trang gốc. Tín hiệu chỉ dùng để bỏ trạng thái cũ. Không nhận quyền từ thông điệp của tab khác. Khi phiên đã bị thu hồi bên ngoài, ẩn màn hình riêng và gỡ đăng ký bảo vệ draft trước khi thay tài liệu. Consumer dùng afterRenderEffect sau khi gỡ outlet, có link tải lại dự phòng. Thử khi form đang sửa dở.

Quy tắc phạm vi cụ thể do domain quyết định; đoạn trên là mã giả minh họa.

## Kiểm tra tự động

`no-restricted-syntax` kiểm chuỗi trong `permission:` khớp `MODULE_ENTITY_C_ACTION`, gồm cả tên entity nhiều từ như `MDM_PRODUCT_CATEGORY_C_LIST`; custom rule `local/no-permission-call-in-template` chặn `hasPermission()` trong template. Kiểm tra A thuộc backend. Xem [ESLint](eslint.md).

## Nghiệm thu

- [ ] Đúng thứ tự MODULE_ENTITY_TYPE_ACTION.
- [ ] UI gán Role chỉ có nhóm G.
- [ ] Route có data.permission; route cha có canActivateChild.
- [ ] Backend kiểm A và phạm vi bản ghi.
