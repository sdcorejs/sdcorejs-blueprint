# Product · danh sách mở lạnh

Chromium với Desktop Chrome 1280×720 và Pixel 7 giả lập 412×839. Mỗi ca vào thẳng `/alpha/product` bằng trang mới. Core và trình duyệt thật, API danh sách là fixture của Angular. Ảnh ghi lại giao diện. Mở DOM để xem cây trợ năng, aria-label, aria-labelledby, title, focus và truy vấn.

| Bộ | Host | Màn hình | Trang trước · Trang sau | Kết quả | Bằng chứng mở lạnh |
|---|---|---|---|---|---|
| 22.3.1 | Mặc định | 1280x720 | Trang trước · Trang sau | Đạt | [Ảnh](default-baseline/list/1280x720/cold.png) · [DOM](default-baseline/list/1280x720/cold.json) |
| 22.3.1 | Mặc định | 412x839 | Trang trước · Trang sau | Đạt | [Ảnh](default-baseline/list/412x839/cold.png) · [DOM](default-baseline/list/412x839/cold.json) |
| 22.3.14 | Mặc định | 1280x720 | ∅ · ∅ | Trượt khi tìm nút theo tên | [Ảnh](default-stable/list/1280x720/cold.png) · [DOM](default-stable/list/1280x720/cold.json) |
| 22.3.14 | Mặc định | 412x839 | ∅ · ∅ | Trượt khi tìm nút theo tên | [Ảnh](default-stable/list/412x839/cold.png) · [DOM](default-stable/list/412x839/cold.json) |
| 22.3.1 | Kiểm API, catalog đồng bộ | 1280x720 | Trang trước · Trang sau | Đạt | [Ảnh](baseline/list/1280x720/cold.png) · [DOM](baseline/list/1280x720/cold.json) |
| 22.3.1 | Kiểm API, catalog đồng bộ | 412x839 | Trang trước · Trang sau | Đạt | [Ảnh](baseline/list/412x839/cold.png) · [DOM](baseline/list/412x839/cold.json) |
| 22.3.14 | Chờ initialize() | 1280x720 | Trang trước · Trang sau | Đạt | [Ảnh](stable/list/1280x720/cold.png) · [DOM](stable/list/1280x720/cold.json) |
| 22.3.14 | Chờ initialize() | 412x839 | Trang trước · Trang sau | Đạt | [Ảnh](stable/list/412x839/cold.png) · [DOM](stable/list/412x839/cold.json) |

Cùng bản Core 22.3.14 npm, mở lạnh mặc định cho hai tên rỗng ở cả hai kích thước. Test dừng khi tìm Trang trước. Với host có initializer, cả hai nút có tên. Kết quả của host này chưa chứng minh thư viện đã xử lý nạp muộn. Bản 22.3.1 không có initialize().

## Bàn phím và trạng thái

Enter trên Trang sau chuyển đến ALPHA-21, Enter trên Trang trước về ALPHA-one. Lọc 29, sắp xếp tăng theo mã và mở ALPHA-29 bằng Enter. Quay lại phải giữ bộ lọc, thứ tự và focus trên liên kết vừa mở. Khi chỉ còn một hàng, bảng ẩn phân trang. Bỏ lọc khôi phục 20 hàng và cả hai tên.

| Bộ và host | Màn hình | Trạng thái | Focus | Bằng chứng |
|---|---|---|---|---|
| default-baseline | 1280x720 | Mở lạnh | BODY | [Ảnh](default-baseline/list/1280x720/cold.png) · [DOM](default-baseline/list/1280x720/cold.json) |
| default-baseline | 1280x720 | Focus Trang sau | BUTTON Trang sau | [Ảnh](default-baseline/list/1280x720/next-focus.png) · [DOM](default-baseline/list/1280x720/next-focus.json) |
| default-baseline | 1280x720 | Focus Trang trước | BUTTON Trang trước | [Ảnh](default-baseline/list/1280x720/previous-focus.png) · [DOM](default-baseline/list/1280x720/previous-focus.json) |
| default-baseline | 1280x720 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](default-baseline/list/1280x720/filtered.png) · [DOM](default-baseline/list/1280x720/filtered.json) |
| default-baseline | 1280x720 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](default-baseline/list/1280x720/sorted.png) · [DOM](default-baseline/list/1280x720/sorted.json) |
| default-baseline | 1280x720 | Chi tiết | BODY | [Ảnh](default-baseline/list/1280x720/detail.png) · [DOM](default-baseline/list/1280x720/detail.json) |
| default-baseline | 1280x720 | Quay lại | A ALPHA-29 | [Ảnh](default-baseline/list/1280x720/back.png) · [DOM](default-baseline/list/1280x720/back.json) |
| default-baseline | 1280x720 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](default-baseline/list/1280x720/restored.png) · [DOM](default-baseline/list/1280x720/restored.json) |
| default-baseline | 412x839 | Mở lạnh | BODY | [Ảnh](default-baseline/list/412x839/cold.png) · [DOM](default-baseline/list/412x839/cold.json) |
| default-baseline | 412x839 | Focus Trang sau | BUTTON Trang sau | [Ảnh](default-baseline/list/412x839/next-focus.png) · [DOM](default-baseline/list/412x839/next-focus.json) |
| default-baseline | 412x839 | Focus Trang trước | BUTTON Trang trước | [Ảnh](default-baseline/list/412x839/previous-focus.png) · [DOM](default-baseline/list/412x839/previous-focus.json) |
| default-baseline | 412x839 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](default-baseline/list/412x839/filtered.png) · [DOM](default-baseline/list/412x839/filtered.json) |
| default-baseline | 412x839 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](default-baseline/list/412x839/sorted.png) · [DOM](default-baseline/list/412x839/sorted.json) |
| default-baseline | 412x839 | Chi tiết | BODY | [Ảnh](default-baseline/list/412x839/detail.png) · [DOM](default-baseline/list/412x839/detail.json) |
| default-baseline | 412x839 | Quay lại | A ALPHA-29 | [Ảnh](default-baseline/list/412x839/back.png) · [DOM](default-baseline/list/412x839/back.json) |
| default-baseline | 412x839 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](default-baseline/list/412x839/restored.png) · [DOM](default-baseline/list/412x839/restored.json) |
| baseline | 1280x720 | Mở lạnh | BODY | [Ảnh](baseline/list/1280x720/cold.png) · [DOM](baseline/list/1280x720/cold.json) |
| baseline | 1280x720 | Focus Trang sau | BUTTON Trang sau | [Ảnh](baseline/list/1280x720/next-focus.png) · [DOM](baseline/list/1280x720/next-focus.json) |
| baseline | 1280x720 | Focus Trang trước | BUTTON Trang trước | [Ảnh](baseline/list/1280x720/previous-focus.png) · [DOM](baseline/list/1280x720/previous-focus.json) |
| baseline | 1280x720 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](baseline/list/1280x720/filtered.png) · [DOM](baseline/list/1280x720/filtered.json) |
| baseline | 1280x720 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](baseline/list/1280x720/sorted.png) · [DOM](baseline/list/1280x720/sorted.json) |
| baseline | 1280x720 | Chi tiết | BODY | [Ảnh](baseline/list/1280x720/detail.png) · [DOM](baseline/list/1280x720/detail.json) |
| baseline | 1280x720 | Quay lại | A ALPHA-29 | [Ảnh](baseline/list/1280x720/back.png) · [DOM](baseline/list/1280x720/back.json) |
| baseline | 1280x720 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](baseline/list/1280x720/restored.png) · [DOM](baseline/list/1280x720/restored.json) |
| baseline | 412x839 | Mở lạnh | BODY | [Ảnh](baseline/list/412x839/cold.png) · [DOM](baseline/list/412x839/cold.json) |
| baseline | 412x839 | Focus Trang sau | BUTTON Trang sau | [Ảnh](baseline/list/412x839/next-focus.png) · [DOM](baseline/list/412x839/next-focus.json) |
| baseline | 412x839 | Focus Trang trước | BUTTON Trang trước | [Ảnh](baseline/list/412x839/previous-focus.png) · [DOM](baseline/list/412x839/previous-focus.json) |
| baseline | 412x839 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](baseline/list/412x839/filtered.png) · [DOM](baseline/list/412x839/filtered.json) |
| baseline | 412x839 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](baseline/list/412x839/sorted.png) · [DOM](baseline/list/412x839/sorted.json) |
| baseline | 412x839 | Chi tiết | BODY | [Ảnh](baseline/list/412x839/detail.png) · [DOM](baseline/list/412x839/detail.json) |
| baseline | 412x839 | Quay lại | A ALPHA-29 | [Ảnh](baseline/list/412x839/back.png) · [DOM](baseline/list/412x839/back.json) |
| baseline | 412x839 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](baseline/list/412x839/restored.png) · [DOM](baseline/list/412x839/restored.json) |
| stable | 1280x720 | Mở lạnh | BODY | [Ảnh](stable/list/1280x720/cold.png) · [DOM](stable/list/1280x720/cold.json) |
| stable | 1280x720 | Focus Trang sau | BUTTON Trang sau | [Ảnh](stable/list/1280x720/next-focus.png) · [DOM](stable/list/1280x720/next-focus.json) |
| stable | 1280x720 | Focus Trang trước | BUTTON Trang trước | [Ảnh](stable/list/1280x720/previous-focus.png) · [DOM](stable/list/1280x720/previous-focus.json) |
| stable | 1280x720 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](stable/list/1280x720/filtered.png) · [DOM](stable/list/1280x720/filtered.json) |
| stable | 1280x720 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](stable/list/1280x720/sorted.png) · [DOM](stable/list/1280x720/sorted.json) |
| stable | 1280x720 | Chi tiết | BODY | [Ảnh](stable/list/1280x720/detail.png) · [DOM](stable/list/1280x720/detail.json) |
| stable | 1280x720 | Quay lại | A ALPHA-29 | [Ảnh](stable/list/1280x720/back.png) · [DOM](stable/list/1280x720/back.json) |
| stable | 1280x720 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](stable/list/1280x720/restored.png) · [DOM](stable/list/1280x720/restored.json) |
| stable | 412x839 | Mở lạnh | BODY | [Ảnh](stable/list/412x839/cold.png) · [DOM](stable/list/412x839/cold.json) |
| stable | 412x839 | Focus Trang sau | BUTTON Trang sau | [Ảnh](stable/list/412x839/next-focus.png) · [DOM](stable/list/412x839/next-focus.json) |
| stable | 412x839 | Focus Trang trước | BUTTON Trang trước | [Ảnh](stable/list/412x839/previous-focus.png) · [DOM](stable/list/412x839/previous-focus.json) |
| stable | 412x839 | Lọc 29 | INPUT Tìm kiếm | [Ảnh](stable/list/412x839/filtered.png) · [DOM](stable/list/412x839/filtered.json) |
| stable | 412x839 | Mã tăng dần | DIV Mã sản phẩm | [Ảnh](stable/list/412x839/sorted.png) · [DOM](stable/list/412x839/sorted.json) |
| stable | 412x839 | Chi tiết | BODY | [Ảnh](stable/list/412x839/detail.png) · [DOM](stable/list/412x839/detail.json) |
| stable | 412x839 | Quay lại | A ALPHA-29 | [Ảnh](stable/list/412x839/back.png) · [DOM](stable/list/412x839/back.json) |
| stable | 412x839 | Bỏ lọc | INPUT Tìm kiếm | [Ảnh](stable/list/412x839/restored.png) · [DOM](stable/list/412x839/restored.json) |
