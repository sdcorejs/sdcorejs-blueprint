# App Router và trạng thái trang

## Cây route

`app/` sở hữu segment URL. `page.tsx` là điểm vào giao diện, `layout.tsx` giữ khung chung, `route.ts` phục vụ HTTP ở đường dẫn riêng. Có thể dùng route group như `(portal)` để thay layout mà không thêm segment. Không đặt page và route handler cùng một URL. Với ID dạng slug phải dành riêng `create`. Khi đổi URL đã phát hành, kiểm tra bookmark và redirect.

| URL | Điểm vào | Dữ liệu |
| --- | --- | --- |
| `/sales/order` | [Tạo và duyệt đơn](sales.md) | Phiên, danh mục, đơn và lịch sử |
| `/mdm/product` | [Danh sách](rendering.md) | `searchParams`, quyền đọc và danh sách |
| `/mdm/product/1` | [Chi tiết](rendering.md) | `params`, quyền và DTO đúng ID |
| `/mdm/product/create` | [Tạo](actions.md) | Quyền ghi |
| `/mdm/product/1/update` | [Sửa](actions.md) | Quyền ghi và bản ghi ban đầu |
| `/api/product/1/stock` | [Route Handler](client-data.md) | Phiên và quyền trên bản ghi |

<!-- example: src/app/layout.tsx -->
```tsx
import type { ReactNode } from 'react';
import { Navigation } from './navigation';

export const metadata = { title: 'Sản phẩm · MDM' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Navigation />
        <main>{children}</main>
      </body>
    </html>
  );
}
```

## Rời đơn đang sửa

Gắn onNavigate cho Link điều hướng nội bộ có thể rời đơn. Trình duyệt xử lý cảnh báo khi tải tài liệu khác. Dùng liên kết tài liệu thông thường để vào Sales và mở lại đơn. Lưu nháp server trước khi rời màn hình nếu cần giữ dữ liệu. Không dựa vào beforeunload để giữ nội dung khi thiết bị tắt đột ngột.

<!-- example: src/app/navigation.tsx -->
```tsx
'use client';
import Link from 'next/link';

export function Navigation() {
  function leave(event: { preventDefault(): void }) {
    if (document.querySelector('form[data-confirm-leave="true"]') &&
        !window.confirm('Rời đơn và bỏ thay đổi chưa lưu?')) event.preventDefault();
  }
  return <nav aria-label="Điều hướng chính">
    <Link href="/mdm/product" onNavigate={leave}>Sản phẩm</Link>{' '}
    <Link href="/vi/catalog" onNavigate={leave}>Danh mục</Link>{' '}
    <a href="/sales/order">Đơn hàng</a>
  </nav>;
}
```

## Chờ dữ liệu

Trong baseline này, `params` và `searchParams` là Promise. Đọc tại page hoặc handler, kiểm tra dữ liệu trước khi sử dụng. Dùng `loading.tsx` để stream phần khung trước khi dữ liệu đến. Để list, detail và form sửa hiện được khi tắt JavaScript, mẫu bỏ `loading.tsx` trên các segment này. Chỉ stream vùng phụ chấp nhận phụ thuộc hydration.

## Không tìm thấy

Dùng `notFound()` khi ID sai hoặc bản ghi không tồn tại. Khi đã stream header, giao diện not-found có thể đi kèm HTTP 200. Với deep link tắt JavaScript, bảo đảm có thông báo ở lớp HTTP nếu boundary lỗi của framework cần hydration. Kiểm tra nội dung hiển thị và contract HTTP riêng của API. Không đổi lỗi quyền hay mất mạng thành 404.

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

## HTML 404 tại gateway

Khi mở trực tiếp một bản ghi thiếu với JavaScript bị tắt, Next.js trong bộ kiểm chứng trả HTTP 404 nhưng nội dung lỗi có thể chỉ hiện sau hydration. Nếu cần hỗ trợ trường hợp này, gateway có thể gọi `productFallback(request, response)` sau khi nhận response từ Next.js, trước khi gửi header cho browser. Chỉ thay tài liệu HTML 404 của detail, update và slug catalog bằng trang tĩnh có đường quay lại đúng ngôn ngữ. Giữ nguyên các phản hồi RSC, API, chuyển hướng, lỗi khác và trang đã stream với status 200.

Đây là hàm dành cho host dùng Fetch API. `next start` không tự kích hoạt hàm này. Bộ thử dùng gateway HTTP trên loopback. Khi áp dụng, giữ chính sách header của host và đối chiếu đường dẫn với base path của ứng dụng.

<!-- example: src/gateway/product-fallback.ts -->
```ts
export async function productFallback(request: Request, upstream: Response) {
  const path = new URL(request.url).pathname;
  const locale = /^\/(vi|en)\/catalog\/[^/]+\/?$/.exec(path)?.[1];
  if (request.method !== 'GET' || upstream.status !== 404 ||
      (!locale && !/^\/mdm\/product\/[^/]+(?:\/update)?\/?$/.test(path)) ||
      request.headers.has('rsc') || !request.headers.get('accept')?.includes('text/html') ||
      upstream.headers.get('content-type')?.split(';')[0] !== 'text/html') return upstream;

  await upstream.body?.cancel();
  return new Response(
    locale === 'en' ? '<!doctype html><html lang="en"><title>Not found</title><main><h1>Not found</h1><a href="/en/catalog">Catalog</a></main></html>' :
    locale === 'vi' ? '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Không tìm thấy</title><main><h1>Không tìm thấy</h1><a href="/vi/catalog">Danh mục</a></main></html>' :
    '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Không tìm thấy sản phẩm</title>' +
    '<main><h1>Không tìm thấy sản phẩm</h1><a href="/mdm/product">Sản phẩm</a></main></html>',
    { status: 404, headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    } },
  );
}
```

## Nghiệm thu

- [ ] Deep link và reload hoạt động cho list, detail, create và update.
- [ ] URL sai, lỗi quyền và lỗi upstream dẫn tới trạng thái riêng.
- [ ] Điều hướng không phụ thuộc việc mở list trước.
- [ ] Nếu bật gateway, mở thẳng ID thiếu khi tắt JavaScript vẫn thấy thông báo và nhận HTTP 404.
