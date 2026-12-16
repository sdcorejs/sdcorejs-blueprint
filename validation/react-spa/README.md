# React SPA consumer

Xem [hướng dẫn SPA](../../react/spa/README.md). Dùng Node 24 và chạy tại thư mục này.

```sh
npm ci
npx playwright install chromium
npm run check
```

Bộ trích ghép mã từ Foundation và SPA vào `generated/src`. Vite build sau khi TypeScript strict đạt. Playwright chạy trên output production qua host 127.0.0.1:4325. Tài khoản kiểm thử và [API SQLite](../product-api/README.md) chỉ ở host kiểm thử. Không cần Next.js hoặc server của Next.js. Để thử riêng sau khi build, chạy `npm run test:e2e`.

Kịch bản gồm mở URL trực tiếp, quyền đọc/ghi, tìm, phân trang, Back, hủy loader, tạo, cập nhật, từ chối bản ghi khi phiên đổi và khôi phục draft. Khi đã nhận 412, thử cả trường hợp GET để đối chiếu thất bại. Vite có thể báo bỏ chỉ thị `use client` trong bundle trình duyệt. SPA không có ranh giới RSC. Không dùng cấu hình bundle này để phát hành thư viện RSC.

Khi tích hợp, host cần xử lý cookie, CSRF, nguồn API và tín hiệu đổi phiên thật. Không đưa `e2e/host.mjs` vào production.
