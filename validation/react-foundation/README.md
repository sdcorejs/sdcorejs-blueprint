# React Foundation

Trên Node 24, chạy `npm ci` rồi `npm run check` tại đây. Script [trích mẫu](../extract-react.mjs) lấy TS/TSX trong [react/](../../react/README.md), loại phần `nextjs/`. Sau strict TypeScript, Node test kiểm tra paging, validation, HTTP giả lập, cô lập transport và HTML ban đầu bằng React DOM. `generated/` và `dist/` được tạo lại khi chạy.

Kiểm tra độc lập với Next.js. Chưa có router SPA, trình duyệt hay UI library ở tầng này. Xem [Next.js consumer](../nextjs-consumer/README.md) để kiểm tra hydration và luồng người dùng.
