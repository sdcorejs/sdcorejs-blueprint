# SDCoreJS Blueprint

Bộ quy ước, kiến trúc và mẫu triển khai cho các project trong hệ sinh thái SDCoreJS.

- [UI Patterns](ui-patterns/README.md) gồm [Danh sách sản phẩm](ui-patterns/patterns/product-list.md), quy tắc desktop và mobile dùng chung, cùng ví dụ theo framework và design system. Mở `#/ui-patterns/product-list` khi chạy site từ nhánh này.
- [Angular](angular/README.md): kiến trúc ứng dụng Angular với module/feature tự chứa, public configuration, routes, services, assets và tổ chức test.
- [React Foundation và Next.js App Router](react/README.md) gồm cấu trúc feature, service, form, SSR, hydration, CSR theo tương tác, phân quyền, Server Actions và cache. [Mở Next.js trên site](https://sdcorejs.github.io/sdcorejs-blueprint/#/nextjs).
- [NestJS](nestjs/README.md) gồm [module và feature](nestjs/architecture.md), [CRUD Product](nestjs/product.md), TypeORM, PostgreSQL, giao dịch lập duyệt đơn, [outbox](nestjs/operations.md) và [ESLint](nestjs/conventions/eslint.md). [Mở NestJS trên site](https://sdcorejs.github.io/sdcorejs-blueprint/#/nestjs).

Markdown là tài liệu tham khảo cho AI và developer và là nguồn quy tắc. [Site trực quan](https://sdcorejs.github.io/sdcorejs-blueprint/) trình bày lại cùng các quy tắc bằng hình, từng bước và code explorer; mã nguồn site ở [site/](site/README.md). Quy tắc đồng bộ Markdown ↔ UI nằm trong [AGENTS.md](AGENTS.md).

## Mẫu AGENTS.md cho dự án

Chọn [Angular](angular/AGENTS.template.md), [Next.js](react/nextjs/AGENTS.template.md) hoặc [NestJS](nestjs/AGENTS.template.md). Mỗi mẫu là một file độc lập dùng cho repo ứng dụng. Nếu đã có AGENTS.md, ghép phần phù hợp, giữ quy tắc cục bộ. Với monorepo, đặt phần chung ở gốc và hướng dẫn theo phạm vi của từng app. Kiểm tra cơ chế nạp hướng dẫn của công cụ.

Các mẫu giả định Blueprint ở `docs/blueprint/`. Đổi đường dẫn theo checkout, tag hoặc commit mà dự án sử dụng. Giữ nội dung mẫu cạnh tài liệu của track. Không sao chép quy trình vận hành site sang ứng dụng.

## Dùng AI trong dự án Angular

Đọc [hướng dẫn review và áp dụng cho consumer](angular/README.md#ai-review-và-áp-dụng-cho-consumer). Có thể thêm đoạn sau vào `AGENTS.md` của consumer sau khi thay `<blueprint>` bằng đường dẫn tới bản Blueprint mà dự án sử dụng.

> Trước khi review hoặc sửa Angular, đọc `<blueprint>/angular/README.md`, mục “AI review và áp dụng cho consumer”, rồi mở các tài liệu liên quan. Khi review, giữ nguyên source và dẫn chứng bằng vị trí code, tác động và mục Blueprint tương ứng. Khi được yêu cầu sửa, giới hạn thay đổi theo phạm vi được giao, chạy kiểm tra của dự án này và báo rõ phần chưa kiểm chứng.

## Dùng AI trong dự án React hoặc Next.js

Đọc [hướng dẫn cho consumer](react/README.md#ai-review-và-áp-dụng). Xác định router, phiên bản, nơi lấy dữ liệu và runtime trước khi áp dụng. Với Next.js, đọc [App Router](react/nextjs/app-router.md) và [SSR, Server Components và hydration](react/nextjs/rendering.md). Giữ module dùng chung độc lập với Next.js.

## Dùng AI trong dự án NestJS

Đọc [hướng dẫn NestJS](nestjs/README.md#ai-review-và-áp-dụng). Theo một lệnh từ request tới bản ghi, thử tranh chấp và lỗi giữa giao dịch. Đối chiếu phiên bản Core và cách quản lý tenant của dự án.

## Phạm vi hiện tại

Đã có [cấu trúc project Angular](angular/project-structure/README.md) và các mẫu code nền tảng. Quy tắc trải nghiệm dùng chung nằm trong [UI Patterns](ui-patterns/README.md). [Mẫu Angular Core](angular/ui-patterns.md) mô tả riêng cách dùng component và hợp đồng của Core.

Mẫu React dùng HTML chuẩn. Next.js minh họa [catalog công khai SSG và ISR](react/nextjs/public-catalog.md), portal theo phiên, [bảng và tương tác](react/nextjs/interactions.md), [tenant và tồn kho realtime](react/nextjs/operations.md). [React SPA](react/spa/README.md) chạy độc lập với Next.js. Hai consumer dùng [API HTTP với SQLite](validation/product-api/README.md) cục bộ. Chưa kiểm chứng Core React, backend bên ngoài hay CDN.

## Product qua hai giao diện

Tạo tại `/alpha/product/create` trên Angular hoặc `/mdm/product/create` trên Next.js. Mở cùng ID từ ứng dụng kia để sửa, thử xóa mềm khi phiên bản cũ và đối chiếu PostgreSQL. [Hợp đồng](nestjs/product.md) giữ cả GET và POST cho danh sách. [Bộ tích hợp](validation/nestjs-consumer/README.md) cấp phiên kiểm thử riêng.

## Lập và duyệt đơn hàng

Thử luồng nhiều module từ `/sales/order`. MDM cung cấp khách hàng và sản phẩm. Sales giữ dòng, tệp và phiên bản. Inventory kiểm tra lại số lượng khi duyệt. Đọc [form React](react/project-structure/order-editor.md), [Next.js App Router](react/nextjs/sales.md) và [Angular](angular/order-editor.md). Bộ [E2E liên ứng dụng](nestjs/testing.md#hai-giao-diện) chạy cả hai chiều qua NestJS và PostgreSQL với phiên giả lập. Các test độc lập vẫn có [API SQLite](validation/product-api/README.md) cho từng frontend và bài hai tiến trình cùng máy.

Tên MDM, Sales và Inventory chỉ dùng minh họa. Áp dụng theo ranh giới nghiệp vụ của dự án.

## Kiểm tra

- [NestJS consumer](validation/nestjs-consumer/README.md) chạy HTTP, giao dịch PostgreSQL và Playwright với hai giao diện.
- [Angular Foundation](validation/angular-foundation/README.md): trích block Markdown, TypeScript/Sass, DI và HTTP.
- [Angular consumer](validation/angular-consumer/README.md): Core UI thật, production AOT, router integration và Playwright desktop/mobile; có CI chạy lại.
- [React Foundation](validation/react-foundation/README.md) kiểm tra strict TypeScript, hợp đồng dữ liệu và HTML ban đầu.
- [Next.js consumer](validation/nextjs-consumer/README.md) build production từ Markdown và chạy Playwright trên ứng dụng và API HTTP SQLite cục bộ.
- [React SPA](validation/react-spa/README.md) kiểm chứng Vite, React Router và Playwright.
- [Site](site/README.md): `npm run check:sync` kiểm site khớp Markdown; build tĩnh và Playwright cho deep link, bàn phím, 390px, contrast.
