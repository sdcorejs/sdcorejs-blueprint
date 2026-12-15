# App Router và trạng thái trang

## Cây route

`app/` sở hữu segment URL. `page.tsx` là điểm vào giao diện, `layout.tsx` giữ khung chung, `route.ts` phục vụ HTTP ở đường dẫn riêng. Có thể dùng route group như `(portal)` để thay layout mà không thêm segment. Không đặt page và route handler cùng một URL. Với ID dạng slug phải dành riêng `create`. Khi đổi URL đã phát hành, kiểm tra bookmark và redirect.

| URL | Điểm vào | Dữ liệu |
| --- | --- | --- |
| `/mdm/product` | [Danh sách](rendering.md) | `searchParams`, quyền đọc và danh sách |
| `/mdm/product/1` | [Chi tiết](rendering.md) | `params`, quyền và DTO đúng ID |
| `/mdm/product/create` | [Tạo](actions.md) | Quyền ghi |
| `/mdm/product/1/update` | [Sửa](actions.md) | Quyền ghi và bản ghi ban đầu |
| `/api/product/1/stock` | [Route Handler](client-data.md) | Phiên và quyền trên bản ghi |

<!-- example: src/app/layout.tsx -->
```tsx
import type { ReactNode } from 'react';
import Link from 'next/link';

export const metadata = { title: 'Sản phẩm · MDM' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <nav aria-label="Điều hướng chính"><Link href="/mdm/product">Sản phẩm</Link></nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
```

## Chờ dữ liệu

Trong baseline này, `params` và `searchParams` là Promise. Đọc tại page hoặc handler, kiểm tra dữ liệu trước khi sử dụng. Dùng `loading.tsx` để stream phần khung trước khi dữ liệu đến. Mẫu chỉ đặt loading ở update. Khi đặt ngay trên list và detail, browser tắt JavaScript có thể giữ nguyên fallback dù nội dung đã đến trong stream. Giữ phần đọc chính ngoài boundary này và kiểm tra nội dung nhìn thấy. Không hiển thị bản ghi cũ như kết quả của ID mới. Khi chỉ một vùng chậm, cân nhắc Suspense gần vùng đó.

<!-- example: src/app/mdm/product/[id]/update/loading.tsx -->
```tsx
export default function Loading() {
  return <p role="status">Đang tải sản phẩm…</p>;
}
```

## Không tìm thấy

Dùng `notFound()` khi ID sai hoặc bản ghi không tồn tại. Khi đã stream header, giao diện not-found có thể đi kèm HTTP 200. Kiểm tra nội dung hiển thị và contract HTTP riêng của API. Không đổi lỗi quyền hay mất mạng thành 404.

<!-- example: src/app/mdm/product/not-found.tsx -->
```tsx
export default function MissingProduct() {
  return <h1>Không tìm thấy sản phẩm</h1>;
}
```

## Lỗi bất ngờ

Đặt `error.tsx` ở segment cần phục hồi. Boundary này là Client Component, bắt lỗi con trong segment, không bắt layout cùng cấp. Lỗi dự kiến khi submit thuộc state của form. Không hiển thị stack trace hoặc chi tiết upstream. Mẫu dùng tải lại đường dẫn để yêu cầu HTML mới khi lỗi server.

<!-- example: src/app/mdm/product/error.tsx -->
```tsx
'use client';

export default function ProductErrorPage() {
  return (
    <section role="alert">
      <h1>Không thể tải sản phẩm</h1>
      <button onClick={() => window.location.reload()}>Tải lại</button>
    </section>
  );
}
```

Xem [Quy ước page](https://nextjs.org/docs/app/api-reference/file-conventions/page) và [xử lý lỗi](https://nextjs.org/docs/app/getting-started/error-handling).

## Nghiệm thu

- [ ] Deep link và reload hoạt động cho list, detail, create và update.
- [ ] URL sai, lỗi quyền và lỗi upstream dẫn tới trạng thái riêng.
- [ ] Điều hướng không phụ thuộc việc mở list trước.
