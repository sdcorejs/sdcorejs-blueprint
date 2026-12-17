# React và Next.js Blueprint

## Phạm vi

Track chính là **Next.js App Router**. Dùng **React Foundation** để tổ chức feature và đặt logic dùng chung. Tài liệu [React SPA](spa/README.md) được giữ để tra cứu cho các dự án đã áp dụng. Mẫu MDM/Product minh họa danh sách, chi tiết, tạo và cập nhật sản phẩm. Với website công khai có thể chỉ dùng phần đọc. Không bắt buộc cài Next.js cho SPA hay áp đặt i18n, SEO và bộ UI của một portal cho mọi dự án.

| Công việc | Điểm vào |
| --- | --- |
| Đặt file, cấu hình, public API và assets | [Cấu trúc](project-structure/README.md) |
| Phân trang, DTO và HTTP | [Service và model](project-structure/services.md) |
| Form, state, component và quyền sở hữu | [State và UI](project-structure/state-management.md) |
| Nối URL với feature và xử lý lỗi | [App Router](nextjs/app-router.md) |
| Chọn vị trí render | [SSR, RSC và hydration](nextjs/rendering.md) |
| Dựng trước website công khai | [Catalog, SEO, SSG và ISR](nextjs/public-catalog.md) |
| Lọc và cập nhật lạc quan | [Bảng và tương tác](nextjs/interactions.md) |
| Tải bổ sung sau tương tác | [CSR và Route Handler](nextjs/client-data.md) |
| Bảo vệ dữ liệu | [Phiên và phân quyền](nextjs/authentication.md) |
| Lưu và làm mới | [Server Actions](nextjs/actions.md) và [cache](nextjs/caching.md) |
| Vận hành nhiều tenant | [Phiên, realtime và log](nextjs/operations.md) |
| Chạy React không dùng Next.js | [SPA và React Router](spa/README.md) |
| Form nhiều bước | [Đơn hàng, picker và tệp](project-structure/order-editor.md) và [duyệt đơn](nextjs/sales.md) |
| Kiểm chứng | [Testing](project-structure/testing.md) |

## Quy tắc chung

- Application ghép route, phiên và cấu hình. Module sở hữu nghiệp vụ. Feature công bố đúng phần consumer cần.
- Mỗi state có một chủ sở hữu. Giữ bộ lọc cần chia sẻ trong URL, bản nháp trong form, dữ liệu có thẩm quyền ở server.
- Đặt tương tác ở Client Component nhỏ nhất có ý nghĩa. Không dùng `'use client'` để thay cho quyết định tải dữ liệu.
- Kiểm tra quyền ở nơi đọc và ghi. Chỉ gửi trường cần hiển thị ra trình duyệt.
- MUST là bắt buộc trong phạm vi áp dụng. SHOULD là mặc định có thể thay đổi khi có lý do. MAY là tùy chọn.

## AI review và áp dụng

Dùng [mẫu AGENTS.md](nextjs/AGENTS.template.md) cho ứng dụng mới hoặc ghép phần cần thiết vào hướng dẫn đang có. Đổi `docs/blueprint/` theo vị trí bản Blueprint đã chọn và ghi lại tag hoặc commit. Không ghi đè hướng dẫn của dự án.

Xác định phiên bản từ manifest và lockfile của consumer, router đang dùng, runtime và chính sách cache. Lần theo URL trực tiếp, HTML đầu, thao tác sau hydration và điểm ghi. Khi chỉ review, giữ nguyên source và dẫn file, dòng, hành vi, tác động, mục Blueprint và cách kiểm tra lại. Khi được giao sửa, bảo toàn URL, contract và thay đổi cục bộ. Không tự chuyển Pages Router sang App Router. Chạy lệnh có thật của dự án và ghi rõ phần chưa kiểm chứng.

## Kiểm chứng

[React Foundation](../validation/react-foundation/README.md) biên dịch các mẫu dùng chung và kiểm tra model, HTTP cùng HTML React. [Next.js consumer](../validation/nextjs-consumer/README.md) ghép thêm mẫu App Router, build production và chạy Playwright với API SQLite cục bộ và các tình huống giả lập.

Bộ [E2E Sales](../nestjs/testing.md#hai-giao-diện) dùng chung NestJS và PostgreSQL với Angular. [React SPA](../validation/react-spa/README.md) build bằng Vite và chạy Playwright với React Router. Phiên bản kiểm tra lấy từ manifest của từng consumer. Mẫu dùng HTML chuẩn, chưa chứng minh tương thích của Core React hay backend sản xuất.

## Nghiệm thu

- [ ] Xác định router, phiên bản và luồng dữ liệu của consumer.
- [ ] Phân biệt phần dùng chung, phần riêng của Next.js và fixture kiểm thử.
