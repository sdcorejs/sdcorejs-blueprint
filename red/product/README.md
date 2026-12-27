# Product 101 · red

Mỗi dòng ghi từ lần bấm Lưu đến trước khi chủ động chấp nhận hoặc tải lại. Xem JSON để đối chiếu cả lượt phục hồi, số request, If-Match, focus, tên truy cập, nút và phiên bản trong DB. Giá trị scope chỉ được so sánh. Dùng PostgreSQL và Nest thật, chỉ tạo 503 hoặc ngắt kết nối ở ca tạm thời.

| Màn hình | Ca | HTTP | DB | Thử lại | Bằng chứng |
|---|---|---|---|---|---|
| Desktop-Chrome | get409 | PUT 412 → GET 409 | Táo đỏ v2 | Có | [HTTP, DB, DOM](Desktop-Chrome/get409/product.json) · [draft](Desktop-Chrome/get409/draft.png) · [session](Desktop-Chrome/get409/session.png) |
| Desktop-Chrome | retry409 | PUT 412 → GET 503 → GET 409 | Táo đỏ v2 | Có | [HTTP, DB, DOM](Desktop-Chrome/retry409/product.json) · [draft](Desktop-Chrome/retry409/draft.png) · [temporary](Desktop-Chrome/retry409/temporary.png) · [session](Desktop-Chrome/retry409/session.png) |
| Pixel-7 | get409 | PUT 412 → GET 409 | Táo đỏ v2 | Có | [HTTP, DB, DOM](Pixel-7/get409/product.json) · [draft](Pixel-7/get409/draft.png) · [session](Pixel-7/get409/session.png) |
| Pixel-7 | retry409 | PUT 412 → GET 503 → GET 409 | Táo đỏ v2 | Có | [HTTP, DB, DOM](Pixel-7/retry409/product.json) · [draft](Pixel-7/retry409/draft.png) · [temporary](Pixel-7/retry409/temporary.png) · [session](Pixel-7/retry409/session.png) |
