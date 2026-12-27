# Ảnh và DOM của hai bản sao

Chỉ các bản sao đã áp dụng [thay đổi API](candidate-only.patch) mới biên dịch được. Kết quả của mã ban đầu nằm ở [log lỗi](compatibility.json). [Tổng hợp và giới hạn](README.md).

Desktop Chrome 1280×720 và Pixel 7 mô phỏng 412×839 là kích thước CSS. Ảnh gốc có thể lớn hơn do tỉ lệ điểm ảnh. DOM lấy từ cây trợ năng của Playwright. Dữ liệu của phần danh sách và hộp thoại do fixture cung cấp.

## Host mặc định

[Bundle](default/bundle.json) · [E2E gốc](logs/default-adapted.txt) · [Kiểm tra bổ sung](logs/default-probe.txt) · [Liên ứng dụng](logs/default-api.txt)

### Mở lạnh · default

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Mở trực tiếp /alpha/product | [Ảnh](default/cold/1280x720/cold.png) · [DOM](default/cold/1280x720/cold.json) | [Ảnh](default/cold/412x839/cold.png) · [DOM](default/cold/412x839/cold.json) |
| Đặt focus Trang sau | [Ảnh](default/cold/1280x720/next-focus.png) · [DOM](default/cold/1280x720/next-focus.json) | [Ảnh](default/cold/412x839/next-focus.png) · [DOM](default/cold/412x839/next-focus.json) |
| Sang trang 2 và đặt focus Trang trước | [Ảnh](default/cold/1280x720/previous-focus.png) · [DOM](default/cold/1280x720/previous-focus.json) | [Ảnh](default/cold/412x839/previous-focus.png) · [DOM](default/cold/412x839/previous-focus.json) |
| Tìm 29 | [Ảnh](default/cold/1280x720/filtered.png) · [DOM](default/cold/1280x720/filtered.json) | [Ảnh](default/cold/412x839/filtered.png) · [DOM](default/cold/412x839/filtered.json) |
| Sắp xếp mã tăng dần | [Ảnh](default/cold/1280x720/sorted.png) · [DOM](default/cold/1280x720/sorted.json) | [Ảnh](default/cold/412x839/sorted.png) · [DOM](default/cold/412x839/sorted.json) |
| Mở chi tiết | [Ảnh](default/cold/1280x720/detail.png) · [DOM](default/cold/1280x720/detail.json) | [Ảnh](default/cold/412x839/detail.png) · [DOM](default/cold/412x839/detail.json) |
| Back giữ bộ lọc, thứ tự và focus ALPHA-29 | [Ảnh](default/cold/1280x720/back.png) · [DOM](default/cold/1280x720/back.json) | [Ảnh](default/cold/412x839/back.png) · [DOM](default/cold/412x839/back.json) |
| Xóa từ khóa, kiểm lại hai tên | [Ảnh](default/cold/1280x720/restored.png) · [DOM](default/cold/1280x720/restored.json) | [Ảnh](default/cold/412x839/restored.png) · [DOM](default/cold/412x839/restored.json) |

### Giữ tệp dịch tiếng Việt · default

Trong khi chờ, tên hai nút là Previous page và Next page. Sau khi nạp, cả hai nút giữ nguyên phần tử DOM và focus vẫn ở nút kế tiếp.

Hash phản hồi thực và số yêu cầu ở [desktop](default/late/1280x720/verified.json) và [Pixel 7](default/late/412x839/verified.json).

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Đang giữ tệp dịch | [Ảnh](default/late/1280x720/held.png) · [DOM](default/late/1280x720/held.json) | [Ảnh](default/late/412x839/held.png) · [DOM](default/late/412x839/held.json) |
| Đã nạp và focus Trang sau | [Ảnh](default/late/1280x720/ready.png) · [DOM](default/late/1280x720/ready.json) | [Ảnh](default/late/412x839/ready.png) · [DOM](default/late/412x839/ready.json) |
| Enter sang trang 2 | [Ảnh](default/late/1280x720/second.png) · [DOM](default/late/1280x720/second.json) | [Ảnh](default/late/412x839/second.png) · [DOM](default/late/412x839/second.json) |
| Enter trở lại trang 1 | [Ảnh](default/late/1280x720/first.png) · [DOM](default/late/1280x720/first.json) | [Ảnh](default/late/412x839/first.png) · [DOM](default/late/412x839/first.json) |

### Hộp thoại khi rời trang bằng liên kết Quay lại · default

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Tạo · Focus Ở lại | [Ảnh](default/unsaved/1280x720/create-stay.png) · [DOM](default/unsaved/1280x720/create-stay.json) | [Ảnh](default/unsaved/412x839/create-stay.png) · [DOM](default/unsaved/412x839/create-stay.json) |
| Tạo · Giữ nháp | [Ảnh](default/unsaved/1280x720/create-kept.png) · [DOM](default/unsaved/1280x720/create-kept.json) | [Ảnh](default/unsaved/412x839/create-kept.png) · [DOM](default/unsaved/412x839/create-kept.json) |
| Tạo · Focus Bỏ thay đổi | [Ảnh](default/unsaved/1280x720/create-discard.png) · [DOM](default/unsaved/1280x720/create-discard.json) | [Ảnh](default/unsaved/412x839/create-discard.png) · [DOM](default/unsaved/412x839/create-discard.json) |
| Tạo · Đã rời trang | [Ảnh](default/unsaved/1280x720/create-left.png) · [DOM](default/unsaved/1280x720/create-left.json) | [Ảnh](default/unsaved/412x839/create-left.png) · [DOM](default/unsaved/412x839/create-left.json) |
| Sửa · Focus Ở lại | [Ảnh](default/unsaved/1280x720/update-stay.png) · [DOM](default/unsaved/1280x720/update-stay.json) | [Ảnh](default/unsaved/412x839/update-stay.png) · [DOM](default/unsaved/412x839/update-stay.json) |
| Sửa · Giữ nháp | [Ảnh](default/unsaved/1280x720/update-kept.png) · [DOM](default/unsaved/1280x720/update-kept.json) | [Ảnh](default/unsaved/412x839/update-kept.png) · [DOM](default/unsaved/412x839/update-kept.json) |
| Sửa · Focus Bỏ thay đổi | [Ảnh](default/unsaved/1280x720/update-discard.png) · [DOM](default/unsaved/1280x720/update-discard.json) | [Ảnh](default/unsaved/412x839/update-discard.png) · [DOM](default/unsaved/412x839/update-discard.json) |
| Sửa · Đã rời trang | [Ảnh](default/unsaved/1280x720/update-left.png) · [DOM](default/unsaved/1280x720/update-left.json) | [Ảnh](default/unsaved/412x839/update-left.png) · [DOM](default/unsaved/412x839/update-left.json) |

### Mười ca gốc chưa đạt · default

[Tóm tắt](default/unsaved/summary.json). Nhóm này được cấu hình cho desktop. DOM đi kèm gồm snapshot trang hoặc phần hộp thoại Playwright ghi khi kiểm URL.

| Ca gốc | Lỗi | Ảnh và chi tiết |
|---|---|---|
| create: page Back cancels without losing draft, then discards without saving | Hết thời gian chờ | [Ảnh](default/unsaved/create-31.png) · [DOM](default/unsaved/create-31.json) |
| update: page Back cancels without losing draft, then discards without saving | Hết thời gian chờ | [Ảnh](default/unsaved/update-31.png) · [DOM](default/unsaved/update-31.json) |
| create: browser Back can be cancelled and retried, and Forward restores a clean editor | URL khác kỳ vọng | [Ảnh](default/unsaved/create-51.png) · [DOM](default/unsaved/create-51.json) |
| update: browser Back can be cancelled and retried, and Forward restores a clean editor | URL khác kỳ vọng | [Ảnh](default/unsaved/update-51.png) · [DOM](default/unsaved/update-51.json) |
| create: module navigation shares the guard and tears down the previous registration | Hết thời gian chờ | [Ảnh](default/unsaved/create-70.png) · [DOM](default/unsaved/create-70.json) |
| update: module navigation shares the guard and tears down the previous registration | Hết thời gian chờ | [Ảnh](default/unsaved/update-70.png) · [DOM](default/unsaved/update-70.json) |
| create: browser Forward cancellation restores the history position | URL khác kỳ vọng | [Ảnh](default/unsaved/create-101.png) · [DOM](default/unsaved/create-101.json) |
| update: browser Forward cancellation restores the history position | URL khác kỳ vọng | [Ảnh](default/unsaved/update-101.png) · [DOM](default/unsaved/update-101.json) |
| create: failed save keeps both route and unload protection active | Hết thời gian chờ | [Ảnh](default/unsaved/create-122.png) · [DOM](default/unsaved/create-122.json) |
| update: failed save keeps both route and unload protection active | Hết thời gian chờ | [Ảnh](default/unsaved/update-122.png) · [DOM](default/unsaved/update-122.json) |

### Product 101 với Nest và PostgreSQL · default

Mỗi JSON chứa request HTTP, dữ liệu PostgreSQL, nội dung biểu mẫu, trạng thái các nút, focus và cây trợ năng cho từng bước. Chỉ lỗi tạm thời 503 hoặc mất mạng được mô phỏng trên đường đọc.

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| PUT 409 | [HTTP & DB](default/product/Desktop-Chrome/put409/product.json) · [Nháp](default/product/Desktop-Chrome/put409/draft.png) · [Đổi phiên](default/product/Desktop-Chrome/put409/session.png) · [Tải lại](default/product/Desktop-Chrome/put409/reloaded.png) · [Đã lưu](default/product/Desktop-Chrome/put409/saved.png) | [HTTP & DB](default/product/Pixel-7/put409/product.json) · [Nháp](default/product/Pixel-7/put409/draft.png) · [Đổi phiên](default/product/Pixel-7/put409/session.png) · [Tải lại](default/product/Pixel-7/put409/reloaded.png) · [Đã lưu](default/product/Pixel-7/put409/saved.png) |
| PUT 412 → GET 200 | [HTTP & DB](default/product/Desktop-Chrome/compare/product.json) · [Nháp](default/product/Desktop-Chrome/compare/draft.png) · [Đối chiếu](default/product/Desktop-Chrome/compare/comparison.png) · [Chấp nhận](default/product/Desktop-Chrome/compare/accepted.png) · [Đã lưu](default/product/Desktop-Chrome/compare/saved.png) | [HTTP & DB](default/product/Pixel-7/compare/product.json) · [Nháp](default/product/Pixel-7/compare/draft.png) · [Đối chiếu](default/product/Pixel-7/compare/comparison.png) · [Chấp nhận](default/product/Pixel-7/compare/accepted.png) · [Đã lưu](default/product/Pixel-7/compare/saved.png) |
| PUT 412 → GET 503 → GET 200 | [HTTP & DB](default/product/Desktop-Chrome/retry503/product.json) · [Nháp](default/product/Desktop-Chrome/retry503/draft.png) · [Lỗi tạm thời](default/product/Desktop-Chrome/retry503/temporary.png) · [Đối chiếu](default/product/Desktop-Chrome/retry503/comparison.png) · [Chấp nhận](default/product/Desktop-Chrome/retry503/accepted.png) · [Đã lưu](default/product/Desktop-Chrome/retry503/saved.png) | [HTTP & DB](default/product/Pixel-7/retry503/product.json) · [Nháp](default/product/Pixel-7/retry503/draft.png) · [Lỗi tạm thời](default/product/Pixel-7/retry503/temporary.png) · [Đối chiếu](default/product/Pixel-7/retry503/comparison.png) · [Chấp nhận](default/product/Pixel-7/retry503/accepted.png) · [Đã lưu](default/product/Pixel-7/retry503/saved.png) |
| PUT 412 → GET lỗi mạng → GET 200 | [HTTP & DB](default/product/Desktop-Chrome/offline/product.json) · [Nháp](default/product/Desktop-Chrome/offline/draft.png) · [Lỗi tạm thời](default/product/Desktop-Chrome/offline/temporary.png) · [Đối chiếu](default/product/Desktop-Chrome/offline/comparison.png) · [Chấp nhận](default/product/Desktop-Chrome/offline/accepted.png) · [Đã lưu](default/product/Desktop-Chrome/offline/saved.png) | [HTTP & DB](default/product/Pixel-7/offline/product.json) · [Nháp](default/product/Pixel-7/offline/draft.png) · [Lỗi tạm thời](default/product/Pixel-7/offline/temporary.png) · [Đối chiếu](default/product/Pixel-7/offline/comparison.png) · [Chấp nhận](default/product/Pixel-7/offline/accepted.png) · [Đã lưu](default/product/Pixel-7/offline/saved.png) |
| PUT 412 → GET 409 | [HTTP & DB](default/product/Desktop-Chrome/get409/product.json) · [Nháp](default/product/Desktop-Chrome/get409/draft.png) · [Đổi phiên](default/product/Desktop-Chrome/get409/session.png) · [Tải lại](default/product/Desktop-Chrome/get409/reloaded.png) · [Đã lưu](default/product/Desktop-Chrome/get409/saved.png) | [HTTP & DB](default/product/Pixel-7/get409/product.json) · [Nháp](default/product/Pixel-7/get409/draft.png) · [Đổi phiên](default/product/Pixel-7/get409/session.png) · [Tải lại](default/product/Pixel-7/get409/reloaded.png) · [Đã lưu](default/product/Pixel-7/get409/saved.png) |
| PUT 412 → GET 503 → GET 409 | [HTTP & DB](default/product/Desktop-Chrome/retry409/product.json) · [Nháp](default/product/Desktop-Chrome/retry409/draft.png) · [Lỗi tạm thời](default/product/Desktop-Chrome/retry409/temporary.png) · [Đổi phiên](default/product/Desktop-Chrome/retry409/session.png) · [Tải lại](default/product/Desktop-Chrome/retry409/reloaded.png) · [Đã lưu](default/product/Desktop-Chrome/retry409/saved.png) | [HTTP & DB](default/product/Pixel-7/retry409/product.json) · [Nháp](default/product/Pixel-7/retry409/draft.png) · [Lỗi tạm thời](default/product/Pixel-7/retry409/temporary.png) · [Đổi phiên](default/product/Pixel-7/retry409/session.png) · [Tải lại](default/product/Pixel-7/retry409/reloaded.png) · [Đã lưu](default/product/Pixel-7/retry409/saved.png) |

## Host có initializer

[Bundle](initializer/bundle.json) · [E2E gốc](logs/initializer-adapted.txt) · [Kiểm tra bổ sung](logs/initializer-probe.txt) · [Liên ứng dụng](logs/initializer-api.txt)

### Mở lạnh · initializer

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Mở trực tiếp /alpha/product | [Ảnh](initializer/cold/1280x720/cold.png) · [DOM](initializer/cold/1280x720/cold.json) | [Ảnh](initializer/cold/412x839/cold.png) · [DOM](initializer/cold/412x839/cold.json) |
| Đặt focus Trang sau | [Ảnh](initializer/cold/1280x720/next-focus.png) · [DOM](initializer/cold/1280x720/next-focus.json) | [Ảnh](initializer/cold/412x839/next-focus.png) · [DOM](initializer/cold/412x839/next-focus.json) |
| Sang trang 2 và đặt focus Trang trước | [Ảnh](initializer/cold/1280x720/previous-focus.png) · [DOM](initializer/cold/1280x720/previous-focus.json) | [Ảnh](initializer/cold/412x839/previous-focus.png) · [DOM](initializer/cold/412x839/previous-focus.json) |
| Tìm 29 | [Ảnh](initializer/cold/1280x720/filtered.png) · [DOM](initializer/cold/1280x720/filtered.json) | [Ảnh](initializer/cold/412x839/filtered.png) · [DOM](initializer/cold/412x839/filtered.json) |
| Sắp xếp mã tăng dần | [Ảnh](initializer/cold/1280x720/sorted.png) · [DOM](initializer/cold/1280x720/sorted.json) | [Ảnh](initializer/cold/412x839/sorted.png) · [DOM](initializer/cold/412x839/sorted.json) |
| Mở chi tiết | [Ảnh](initializer/cold/1280x720/detail.png) · [DOM](initializer/cold/1280x720/detail.json) | [Ảnh](initializer/cold/412x839/detail.png) · [DOM](initializer/cold/412x839/detail.json) |
| Back giữ bộ lọc, thứ tự và focus ALPHA-29 | [Ảnh](initializer/cold/1280x720/back.png) · [DOM](initializer/cold/1280x720/back.json) | [Ảnh](initializer/cold/412x839/back.png) · [DOM](initializer/cold/412x839/back.json) |
| Xóa từ khóa, kiểm lại hai tên | [Ảnh](initializer/cold/1280x720/restored.png) · [DOM](initializer/cold/1280x720/restored.json) | [Ảnh](initializer/cold/412x839/restored.png) · [DOM](initializer/cold/412x839/restored.json) |

### Giữ tệp dịch tiếng Việt · initializer

Ảnh đang chờ có thể trống vì bootstrap chờ initialize(). Chưa ghi nhận yêu cầu đọc Product tại mốc này.

Hash phản hồi thực và số yêu cầu ở [desktop](initializer/late/1280x720/verified.json) và [Pixel 7](initializer/late/412x839/verified.json).

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Đang giữ tệp dịch | [Ảnh](initializer/late/1280x720/held.png) · [DOM](initializer/late/1280x720/held.json) | [Ảnh](initializer/late/412x839/held.png) · [DOM](initializer/late/412x839/held.json) |
| Đã nạp và focus Trang sau | [Ảnh](initializer/late/1280x720/ready.png) · [DOM](initializer/late/1280x720/ready.json) | [Ảnh](initializer/late/412x839/ready.png) · [DOM](initializer/late/412x839/ready.json) |
| Enter sang trang 2 | [Ảnh](initializer/late/1280x720/second.png) · [DOM](initializer/late/1280x720/second.json) | [Ảnh](initializer/late/412x839/second.png) · [DOM](initializer/late/412x839/second.json) |
| Enter trở lại trang 1 | [Ảnh](initializer/late/1280x720/first.png) · [DOM](initializer/late/1280x720/first.json) | [Ảnh](initializer/late/412x839/first.png) · [DOM](initializer/late/412x839/first.json) |

### Hộp thoại khi rời trang bằng liên kết Quay lại · initializer

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| Tạo · Focus Ở lại | [Ảnh](initializer/unsaved/1280x720/create-stay.png) · [DOM](initializer/unsaved/1280x720/create-stay.json) | [Ảnh](initializer/unsaved/412x839/create-stay.png) · [DOM](initializer/unsaved/412x839/create-stay.json) |
| Tạo · Giữ nháp | [Ảnh](initializer/unsaved/1280x720/create-kept.png) · [DOM](initializer/unsaved/1280x720/create-kept.json) | [Ảnh](initializer/unsaved/412x839/create-kept.png) · [DOM](initializer/unsaved/412x839/create-kept.json) |
| Tạo · Focus Bỏ thay đổi | [Ảnh](initializer/unsaved/1280x720/create-discard.png) · [DOM](initializer/unsaved/1280x720/create-discard.json) | [Ảnh](initializer/unsaved/412x839/create-discard.png) · [DOM](initializer/unsaved/412x839/create-discard.json) |
| Tạo · Đã rời trang | [Ảnh](initializer/unsaved/1280x720/create-left.png) · [DOM](initializer/unsaved/1280x720/create-left.json) | [Ảnh](initializer/unsaved/412x839/create-left.png) · [DOM](initializer/unsaved/412x839/create-left.json) |
| Sửa · Focus Ở lại | [Ảnh](initializer/unsaved/1280x720/update-stay.png) · [DOM](initializer/unsaved/1280x720/update-stay.json) | [Ảnh](initializer/unsaved/412x839/update-stay.png) · [DOM](initializer/unsaved/412x839/update-stay.json) |
| Sửa · Giữ nháp | [Ảnh](initializer/unsaved/1280x720/update-kept.png) · [DOM](initializer/unsaved/1280x720/update-kept.json) | [Ảnh](initializer/unsaved/412x839/update-kept.png) · [DOM](initializer/unsaved/412x839/update-kept.json) |
| Sửa · Focus Bỏ thay đổi | [Ảnh](initializer/unsaved/1280x720/update-discard.png) · [DOM](initializer/unsaved/1280x720/update-discard.json) | [Ảnh](initializer/unsaved/412x839/update-discard.png) · [DOM](initializer/unsaved/412x839/update-discard.json) |
| Sửa · Đã rời trang | [Ảnh](initializer/unsaved/1280x720/update-left.png) · [DOM](initializer/unsaved/1280x720/update-left.json) | [Ảnh](initializer/unsaved/412x839/update-left.png) · [DOM](initializer/unsaved/412x839/update-left.json) |

### Mười ca gốc chưa đạt · initializer

[Tóm tắt](initializer/unsaved/summary.json). Nhóm này được cấu hình cho desktop. DOM đi kèm gồm snapshot trang hoặc phần hộp thoại Playwright ghi khi kiểm URL.

| Ca gốc | Lỗi | Ảnh và chi tiết |
|---|---|---|
| create: page Back cancels without losing draft, then discards without saving | Hết thời gian chờ | [Ảnh](initializer/unsaved/create-31.png) · [DOM](initializer/unsaved/create-31.json) |
| update: page Back cancels without losing draft, then discards without saving | Hết thời gian chờ | [Ảnh](initializer/unsaved/update-31.png) · [DOM](initializer/unsaved/update-31.json) |
| create: browser Back can be cancelled and retried, and Forward restores a clean editor | URL khác kỳ vọng | [Ảnh](initializer/unsaved/create-51.png) · [DOM](initializer/unsaved/create-51.json) |
| update: browser Back can be cancelled and retried, and Forward restores a clean editor | URL khác kỳ vọng | [Ảnh](initializer/unsaved/update-51.png) · [DOM](initializer/unsaved/update-51.json) |
| create: module navigation shares the guard and tears down the previous registration | Hết thời gian chờ | [Ảnh](initializer/unsaved/create-70.png) · [DOM](initializer/unsaved/create-70.json) |
| update: module navigation shares the guard and tears down the previous registration | Hết thời gian chờ | [Ảnh](initializer/unsaved/update-70.png) · [DOM](initializer/unsaved/update-70.json) |
| create: browser Forward cancellation restores the history position | URL khác kỳ vọng | [Ảnh](initializer/unsaved/create-101.png) · [DOM](initializer/unsaved/create-101.json) |
| update: browser Forward cancellation restores the history position | URL khác kỳ vọng | [Ảnh](initializer/unsaved/update-101.png) · [DOM](initializer/unsaved/update-101.json) |
| create: failed save keeps both route and unload protection active | Hết thời gian chờ | [Ảnh](initializer/unsaved/create-122.png) · [DOM](initializer/unsaved/create-122.json) |
| update: failed save keeps both route and unload protection active | Hết thời gian chờ | [Ảnh](initializer/unsaved/update-122.png) · [DOM](initializer/unsaved/update-122.json) |

### Product 101 với Nest và PostgreSQL · initializer

Mỗi JSON chứa request HTTP, dữ liệu PostgreSQL, nội dung biểu mẫu, trạng thái các nút, focus và cây trợ năng cho từng bước. Chỉ lỗi tạm thời 503 hoặc mất mạng được mô phỏng trên đường đọc.

| Trạng thái | Desktop 1280×720 | Pixel 7 412×839 |
|---|---|---|
| PUT 409 | [HTTP & DB](initializer/product/Desktop-Chrome/put409/product.json) · [Nháp](initializer/product/Desktop-Chrome/put409/draft.png) · [Đổi phiên](initializer/product/Desktop-Chrome/put409/session.png) · [Tải lại](initializer/product/Desktop-Chrome/put409/reloaded.png) · [Đã lưu](initializer/product/Desktop-Chrome/put409/saved.png) | [HTTP & DB](initializer/product/Pixel-7/put409/product.json) · [Nháp](initializer/product/Pixel-7/put409/draft.png) · [Đổi phiên](initializer/product/Pixel-7/put409/session.png) · [Tải lại](initializer/product/Pixel-7/put409/reloaded.png) · [Đã lưu](initializer/product/Pixel-7/put409/saved.png) |
| PUT 412 → GET 200 | [HTTP & DB](initializer/product/Desktop-Chrome/compare/product.json) · [Nháp](initializer/product/Desktop-Chrome/compare/draft.png) · [Đối chiếu](initializer/product/Desktop-Chrome/compare/comparison.png) · [Chấp nhận](initializer/product/Desktop-Chrome/compare/accepted.png) · [Đã lưu](initializer/product/Desktop-Chrome/compare/saved.png) | [HTTP & DB](initializer/product/Pixel-7/compare/product.json) · [Nháp](initializer/product/Pixel-7/compare/draft.png) · [Đối chiếu](initializer/product/Pixel-7/compare/comparison.png) · [Chấp nhận](initializer/product/Pixel-7/compare/accepted.png) · [Đã lưu](initializer/product/Pixel-7/compare/saved.png) |
| PUT 412 → GET 503 → GET 200 | [HTTP & DB](initializer/product/Desktop-Chrome/retry503/product.json) · [Nháp](initializer/product/Desktop-Chrome/retry503/draft.png) · [Lỗi tạm thời](initializer/product/Desktop-Chrome/retry503/temporary.png) · [Đối chiếu](initializer/product/Desktop-Chrome/retry503/comparison.png) · [Chấp nhận](initializer/product/Desktop-Chrome/retry503/accepted.png) · [Đã lưu](initializer/product/Desktop-Chrome/retry503/saved.png) | [HTTP & DB](initializer/product/Pixel-7/retry503/product.json) · [Nháp](initializer/product/Pixel-7/retry503/draft.png) · [Lỗi tạm thời](initializer/product/Pixel-7/retry503/temporary.png) · [Đối chiếu](initializer/product/Pixel-7/retry503/comparison.png) · [Chấp nhận](initializer/product/Pixel-7/retry503/accepted.png) · [Đã lưu](initializer/product/Pixel-7/retry503/saved.png) |
| PUT 412 → GET lỗi mạng → GET 200 | [HTTP & DB](initializer/product/Desktop-Chrome/offline/product.json) · [Nháp](initializer/product/Desktop-Chrome/offline/draft.png) · [Lỗi tạm thời](initializer/product/Desktop-Chrome/offline/temporary.png) · [Đối chiếu](initializer/product/Desktop-Chrome/offline/comparison.png) · [Chấp nhận](initializer/product/Desktop-Chrome/offline/accepted.png) · [Đã lưu](initializer/product/Desktop-Chrome/offline/saved.png) | [HTTP & DB](initializer/product/Pixel-7/offline/product.json) · [Nháp](initializer/product/Pixel-7/offline/draft.png) · [Lỗi tạm thời](initializer/product/Pixel-7/offline/temporary.png) · [Đối chiếu](initializer/product/Pixel-7/offline/comparison.png) · [Chấp nhận](initializer/product/Pixel-7/offline/accepted.png) · [Đã lưu](initializer/product/Pixel-7/offline/saved.png) |
| PUT 412 → GET 409 | [HTTP & DB](initializer/product/Desktop-Chrome/get409/product.json) · [Nháp](initializer/product/Desktop-Chrome/get409/draft.png) · [Đổi phiên](initializer/product/Desktop-Chrome/get409/session.png) · [Tải lại](initializer/product/Desktop-Chrome/get409/reloaded.png) · [Đã lưu](initializer/product/Desktop-Chrome/get409/saved.png) | [HTTP & DB](initializer/product/Pixel-7/get409/product.json) · [Nháp](initializer/product/Pixel-7/get409/draft.png) · [Đổi phiên](initializer/product/Pixel-7/get409/session.png) · [Tải lại](initializer/product/Pixel-7/get409/reloaded.png) · [Đã lưu](initializer/product/Pixel-7/get409/saved.png) |
| PUT 412 → GET 503 → GET 409 | [HTTP & DB](initializer/product/Desktop-Chrome/retry409/product.json) · [Nháp](initializer/product/Desktop-Chrome/retry409/draft.png) · [Lỗi tạm thời](initializer/product/Desktop-Chrome/retry409/temporary.png) · [Đổi phiên](initializer/product/Desktop-Chrome/retry409/session.png) · [Tải lại](initializer/product/Desktop-Chrome/retry409/reloaded.png) · [Đã lưu](initializer/product/Desktop-Chrome/retry409/saved.png) | [HTTP & DB](initializer/product/Pixel-7/retry409/product.json) · [Nháp](initializer/product/Pixel-7/retry409/draft.png) · [Lỗi tạm thời](initializer/product/Pixel-7/retry409/temporary.png) · [Đổi phiên](initializer/product/Pixel-7/retry409/session.png) · [Tải lại](initializer/product/Pixel-7/retry409/reloaded.png) · [Đã lưu](initializer/product/Pixel-7/retry409/saved.png) |
