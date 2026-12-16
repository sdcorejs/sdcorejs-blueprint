# CSR và Route Handler

## Tải sau tương tác

Ở trang chi tiết, người dùng cần tên ngay nhưng chỉ đôi khi cần số lượng tồn. HTML đầu đã có tên và nút. Sau hydration, [StockCheck](../project-structure/state-management.md) gọi URL cùng origin khi bấm. Kết quả mới được render ở browser. Không tải tồn kho ở cả page lẫn client.

Đây là CSR cho một vùng. Chỉ dùng `dynamic` với `ssr: false` bên trong Client Component khi dependency thật sự yêu cầu browser và có phương án chờ phù hợp. Không tắt SSR cho cả trang chỉ để dùng một nút.

## Biên HTTP

Mỗi request kiểm tra cookie và quyền đọc rồi tải đúng ID qua service. Handler có thể được gọi độc lập với UI. Không nhận URL upstream từ query. Chỉ trả số lượng được phép, bao gồm 0. Hạn chế cache ở cả response lỗi và thành công. Khi UI gửi scope cũ, trả 409 để tải lại đúng phiên thay vì ghép dữ liệu của hai người.

<!-- example: src/app/api/product/[id]/stock/route.ts -->
```ts
import { ProductError } from '@/modules/mdm/features/product';
import { products } from '@/server/products';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const { service, scope } = await products('read');
    const expected = request.headers.get('X-View-Scope');
    if (expected !== null && expected !== scope) return new Response(null, { status: 409, headers });
    return Response.json(await service.stock(id), { headers });
  } catch (error) {
    const status = error instanceof ProductError && [401, 403, 404].includes(error.status)
      ? error.status : 502;
    return Response.json({ error: 'Không thể tải tồn kho' }, { status, headers });
  }
}
```

## Chờ và lỗi

Khóa nút trong lúc chờ. Khi bị từ chối hoặc quá hạn, báo lỗi và cho thử lại. Không đổi lỗi thành tồn kho bằng 0. Nếu consumer cần hướng dẫn đăng nhập lại, phân biệt 401 với 403 ngay ở UI. Mẫu giữ thông báo UI chung và phân biệt status ở handler.

Xem [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers).

## Nghiệm thu

- [ ] Chưa bấm thì chưa tải tồn kho.
- [ ] Số 0 hiển thị rõ, lỗi có thể thử lại.
- [ ] Gọi thẳng endpoint thiếu phiên hoặc quyền nhận đúng mã HTTP.
