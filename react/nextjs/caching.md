# Cache và tính nhất quán

## Dữ liệu theo phiên

Mẫu dùng App Router với Cache Components tắt. Mọi fetch tới API riêng đi qua [transport server](authentication.md) có `cache: 'no-store'`. [Handler tồn kho](client-data.md) trả `Cache-Control: private, no-store`. Đây là hai lớp khác nhau. Không dùng cache dùng chung cho dữ liệu phụ thuộc phiên, quyền hoặc tenant chỉ theo ID sản phẩm.

Khi đổi tài khoản, xóa state riêng và làm mới cây route theo cơ chế auth của consumer. `no-store` của fetch server không tự xóa state React hay dữ liệu đã có trong bộ nhớ router. Với cache phía client, khóa cache phải bao gồm phạm vi người dùng và điều kiện truy vấn. Kiểm tra chuyển tài khoản trong cùng browser khi tích hợp đăng nhập thật.

## Dữ liệu công khai

Với catalog công khai giống nhau cho mọi người, có thể chủ động cache bằng `force-cache` và thời hạn `next.revalidate` phù hợp hoặc dùng tag để làm mới theo nhóm. Đặt thời hạn theo mức chấp nhận dữ liệu cũ. Không ghép `no-store` với thời gian revalidate dương trong cùng fetch. Nếu bật Cache Components, đối chiếu hướng dẫn theo đúng phiên bản và xem xét lại biên dữ liệu động.

## Làm mới sau ghi

[Action lưu](actions.md) gọi `revalidatePath` cho list, detail và trang sửa có liên quan, sau đó chuyển hướng. Dữ liệu gốc của mẫu vẫn đọc mới ở upstream. `router.refresh()` yêu cầu lại cây server hiện tại nhưng không tự xóa Data Cache. Nếu nhiều URL chia sẻ dữ liệu gắn tag, xem xét `updateTag` trong Server Action khi cần đọc ngay giá trị mới hoặc `revalidateTag` với profile phù hợp khi chấp nhận kết quả cũ trong lúc cập nhật.

Kiểm tra production build, mở hai phiên có cùng ID nhưng tên khác nhau, sửa một phiên và đọc lại cả hai. Không suy chính sách cache từ HMR lúc chạy dev. Xem [fetch](https://nextjs.org/docs/app/api-reference/functions/fetch) và [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath).

## Nghiệm thu

- [ ] Cùng ID ở hai phiên không trả lẫn dữ liệu.
- [ ] Chọn cache riêng cho dữ liệu công khai và dữ liệu cá nhân.
- [ ] Đọc lại list và detail sau mutation cho đúng giá trị.
