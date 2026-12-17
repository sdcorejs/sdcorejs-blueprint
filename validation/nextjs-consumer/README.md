# Next.js App Router consumer

Ứng dụng kiểm chứng [React và Next.js](../../react/README.md) trích TS/TSX từ Markdown qua [extract-react.mjs](../extract-react.mjs). Thư mục `generated/` được tạo lại khi build. Không sửa output. Dùng Node 24 và lockfile tại đây.

```sh
npm ci
npx playwright install chromium
npm run check
```

Lệnh `check` kiểm tra giao dịch trên SQLite file, sau đó chạy build production bằng webpack với TypeScript strict rồi Playwright. Chạy lại browser riêng sau khi build bằng `npm run test:e2e`. Trên CI Linux cài Chromium với `--with-deps`. Playwright tự khởi động Next trên `127.0.0.1:4321` và API HTTP SQLite trên `127.0.0.1:4322` rồi dừng cả hai. Không cần khóa, backend hoặc phiên thực.

## Kiểm tra

- Mở thẳng `/mdm/product` và `/mdm/product/1` khi tắt JavaScript. Kiểm tra nội dung thực sự nhìn thấy. Kiểm tra cả form cập nhật khi tắt JavaScript. Với detail và update không tồn tại, kiểm tra HTTP 404 và thông báo qua [gateway tùy chọn](../../react/nextjs/app-router.md#html-404-tại-gateway) trên cổng ngẫu nhiên. Khi chỉ chạy `next start`, trang 404 động có thể trống nếu tắt JavaScript.
- Đổi sort, phân trang, reload và Back. Với 199.999 sản phẩm trong SQLite, đi từ trang 99.999 sang 100.000 và kiểm tra bản ghi cuối. Kiểm tra tra cứu tồn kho sau hydration ở 390 px, lỗi và thử lại, số lượng 0.
- Tách hai phiên cùng ID. Từ chối khi thiếu phiên và khi thiếu quyền trên bản ghi. Xử lý ID sai, 404 và sự cố upstream. Kịch bản lỗi 503 có thể in lỗi server có chủ đích vào log.
- Tạo qua Server Action, cập nhật, giữ bản nháp khi lưu lỗi, quay về detail và xem lại list. Đổi quyền sau khi mở form vẫn chặn ghi. Kiểm tra Back khi đổi phiên, đăng xuất liên tab, giữ draft khi rời trang, 412 khi hai editor cùng sửa, mở detail ở tab mới khi đọc để đối chiếu thất bại và 504 sau khi đã tạo.
- Kiểm tra một số dấu hiệu dữ liệu nội bộ trong HTML, JSON và JavaScript client. Đây là regression test cho mẫu.

## Website công khai và dữ liệu thời gian thực

- Kiểm tra `/vi/catalog` và `/en/catalog` trong manifest SSG. `/vi/catalog/cam` dựng theo nhu cầu. `SITE_ORIGIN` là canonical origin lúc build. `CATALOG_API_ORIGIN` cấp dữ liệu đã xuất bản và `CATALOG_WEBHOOK_SECRET` chỉ dùng ở server. Cấu hình Playwright dùng địa chỉ loopback và khóa thử nghiệm.
- E2E thử lọc theo URL, hủy truy vấn cũ, hoàn tác yêu thích, nghe SSE và đóng luồng. ID trùng ở hai tenant chỉ nhận sự kiện trong phạm vi phiên.
- Cấu hình API sản phẩm qua `PRODUCT_API_ORIGIN`. Test dùng SQLite trong bộ nhớ, riêng bài kiểm tra backend khởi động lại từ file. Khi chạy ngoài Playwright cần cấp phiên từ hệ thống xác thực của host.

## Sales và phục hồi

Luồng [tạo và duyệt đơn](../../react/nextjs/sales.md) ở `/sales/order` có hai danh tính kiểm thử, dữ liệu SQLite, lịch sử stream riêng, tải tệp văn bản, kiểm tra quyền và tồn kho. Test tại 390 px. Browser dùng cookie HttpOnly, mọi thao tác ghi kiểm origin ở server. Cấp SITE_ORIGIN bằng origin chuẩn của host khi chạy sau proxy.

Test Product kiểm tra form tắt JavaScript sau 504 và 412, phát hiện draft của phiên bản cũ, đếm request SSR và endpoint đếm riêng. Build kiểm chứng tự mở CMS loopback tạm nếu thiếu CATALOG_API_ORIGIN. Khi triển khai cần cung cấp CMS thật ở cả build và runtime. Đối chiếu redirect, sitemap và 404 khi đổi hoặc gỡ slug.

## Tích hợp NestJS

Bộ [E2E liên ứng dụng](../nestjs-consumer/README.md) chạy bản build này với PRODUCT_API_ORIGIN trỏ tới NestJS. Bộ thử dùng Product, Sales và phiên. Kiểm tra cả SSR và Server Action xóa mềm có xác nhận. Các test độc lập của consumer vẫn dùng API SQLite.

## Giới hạn

Bộ thử [e2e/api.mjs](e2e/api.mjs) dùng [API HTTP SQLite](../product-api/README.md) và thêm điều khiển lỗi chỉ trên loopback. Phiên và dữ liệu có sẵn cho test, reset trước từng ca. Không xuất bản API fixture. Chưa kiểm chứng đăng nhập thật, lưu trữ lâu dài, CDN, Core React, mọi đường rời form hay toàn bộ hành vi khi tắt JavaScript. Khi tự chạy `npm start` sau build, server cần `PRODUCT_API_ORIGIN` và cookie phiên theo [hợp đồng](../../react/nextjs/authentication.md). Điểm vào là `/mdm/product`.
