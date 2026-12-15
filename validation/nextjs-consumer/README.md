# Next.js App Router consumer

Ứng dụng kiểm chứng [React và Next.js](../../react/README.md) trích TS/TSX từ Markdown qua [extract-react.mjs](../extract-react.mjs). Thư mục `generated/` được tạo lại khi build. Không sửa output. Dùng Node 24 và lockfile tại đây.

```sh
npm ci
npx playwright install chromium
npm run check
```

Lệnh `check` chạy build production bằng webpack với TypeScript strict rồi Playwright. Chạy lại browser riêng sau khi build bằng `npm run test:e2e`. Trên CI Linux cài Chromium với `--with-deps`. Playwright tự khởi động Next trên `127.0.0.1:4321` và API giả lập trên `127.0.0.1:4322` rồi dừng cả hai. Không cần khóa, backend hoặc phiên thực.

## Kiểm tra

- Mở thẳng `/mdm/product` và `/mdm/product/1` khi tắt JavaScript. Kiểm tra nội dung thực sự nhìn thấy. Loading boundary chỉ bao trang sửa để tránh giữ nguyên fallback ở hai trang đọc.
- Đổi sort, phân trang, reload và Back. Kiểm tra tra cứu tồn kho sau hydration ở 390 px, lỗi và thử lại, số lượng 0.
- Tách hai phiên cùng ID. Từ chối khi thiếu phiên và khi thiếu quyền trên bản ghi. Xử lý ID sai, 404 và sự cố upstream. Kịch bản lỗi 503 có thể in lỗi server có chủ đích vào log.
- Tạo qua Server Action, cập nhật, giữ bản nháp khi lưu lỗi, quay về detail và xem lại list. Đổi quyền sau khi mở form vẫn chặn ghi.
- Kiểm tra một số dấu hiệu dữ liệu nội bộ trong HTML, JSON và JavaScript client. Đây là regression test cho mẫu.

## Giới hạn

API trong [e2e/api.mjs](e2e/api.mjs) chỉ dùng trên loopback. Phiên và dữ liệu có sẵn cho test, reset trước từng ca. Không xuất bản API fixture. Chưa kiểm chứng đăng nhập thật, lưu trữ lâu dài, CDN, Core React, browser Back làm mất draft hay toàn bộ hành vi khi tắt JavaScript. Khi tự chạy `npm start` sau build, server cần `PRODUCT_API_ORIGIN` và cookie phiên theo [hợp đồng](../../react/nextjs/authentication.md). Điểm vào là `/mdm/product`.
