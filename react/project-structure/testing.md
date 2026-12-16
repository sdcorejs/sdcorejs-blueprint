# Kiểm thử và bàn giao

## Foundation

Chạy `npm ci` và `npm run check` trong [validation/react-foundation](../../validation/react-foundation/README.md). Marker `example` là nguồn duy nhất của file mẫu. Trích phần dùng chung ngoài `react/nextjs/` và `react/spa/`, kiểm tra TypeScript strict và test hợp đồng service, paging, validation và HTML React ban đầu. Không dùng kết quả này để kết luận SSR theo request hoặc hydration đã chạy.

## Next.js production

Chạy `npm ci`, `npx playwright install chromium` và `npm run check` trong [validation/nextjs-consumer](../../validation/nextjs-consumer/README.md). Trích lại cả hai nhóm rồi build Next production. API HTTP SQLite chạy riêng để cả fetch từ server lẫn request browser đi qua HTTP thật. Chạy bài thử trên file SQLite để chứng minh kết quả tạo bền qua khởi động lại. Kiểm tra các bản dịch SSG, webhook ISR, xung đột, đổi phiên và SSE. Không đưa dữ liệu test vào bundle. Kiểm tra HTML khi tắt JavaScript, deep link, trạng thái sau hydration, URL phân trang, đọc theo phiên và ghi.

Từ thư mục gốc của Blueprint, chạy các lệnh sau để tái hiện bản build và các luồng Playwright trong consumer.

```sh
cd validation/nextjs-consumer
npm ci
npx playwright install chromium
npm run check
```

## SPA độc lập

Cài riêng bằng `npm ci` và `npx playwright install chromium` trong [React SPA](../../validation/react-spa/README.md). Chạy `npm run check` để xác nhận bundle Vite không cần Next.js, mở URL trực tiếp, hủy loader cũ và kiểm tra form trên cùng API SQLite.

## Site và consumer thực tế

Trong `site/`, chạy `npm run check` sau khi cài dependency và Chromium. Đối chiếu heading, mã TSX, checklist và deep link desktop/mobile. Khi áp dụng vào dự án, đặt unit test cạnh source, integration theo feature và E2E theo chủ sở hữu luồng. Runner cần tách test khỏi production. Không dùng kết quả fixture để xác nhận API thật, nhà cung cấp phiên, Core UI hay triển khai CDN.

## Nghiệm thu

- [ ] Mẫu dùng chung chạy được khi không cài Next.js.
- [ ] HTML có nội dung trước hydration, tương tác hoạt động sau hydration.
- [ ] Dữ liệu fixture, secret và test helper không xuất hiện trong client bundle.
- [ ] Site hiển thị đúng bản Markdown và đúng phiên bản dependency.
