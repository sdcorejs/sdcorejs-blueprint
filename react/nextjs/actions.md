# Tạo và cập nhật với Server Actions

## Kiểm tra lại khi ghi

Dùng Server Action cho thao tác ghi gắn với form của ứng dụng. Khi cần hợp đồng HTTP cho client khác, dùng Route Handler với chính sách tương ứng. Không tin dữ liệu bind, state trước đó hay FormData. Kiểm tra quyền, ID và tên tại server. Tách quyền tạo với quyền sửa nếu consumer phân biệt hai thao tác.

<!-- example: src/app/mdm/product/actions.ts -->
```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ProductError, productId, productName, type SaveState } from '@/modules/mdm/features/product';
import { products } from '@/server/products';

export async function saveProduct(
  id: string | null, _previous: SaveState, data: FormData,
): Promise<SaveState> {
  let savedId: string;
  try {
    const { service } = await products('write');
    if (id !== null && !productId(id)) return { error: 'Mã định danh không hợp lệ.' };
    const name = productName(data.get('name'));
    if (!name) return { error: 'Nhập tên từ 1 đến 80 ký tự.' };
    savedId = (await service.save(id, name)).id;
  } catch (error) {
    if (error instanceof ProductError) {
      if (error.status === 401) return { error: 'Phiên đã hết hạn.' };
      if (error.status === 403) return { error: 'Bạn không có quyền lưu.' };
      if (error.status === 404) return { error: 'Sản phẩm không còn tồn tại.' };
    }
    return { error: 'Chưa xác nhận được kết quả lưu. Hãy kiểm tra lại.' };
  }
  const detail = '/mdm/product/' + savedId;
  revalidatePath('/mdm/product');
  revalidatePath(detail);
  if (id !== null) revalidatePath(detail + '/update');
  redirect(detail);
}
```

## Tạo mới

Server kiểm quyền trước khi hiển thị. Truyền tham chiếu action với ID null để tạo. Dùng cùng [ProductForm](../project-structure/state-management.md) cho hai màn. Không tự tạo ID ở client hoặc cho phép caller chọn tenant ghi.

<!-- example: src/app/mdm/product/create/page.tsx -->
```tsx
import { ProductForm } from '@/modules/mdm/features/product/client';
import { productPage } from '@/server/product-page';
import { products } from '@/server/products';
import { saveProduct } from '../actions';

export default async function Create() {
  await productPage(() => products('write'));
  return (
    <>
      <h1>Tạo sản phẩm</h1>
      <ProductForm initialName="" saveAction={saveProduct.bind(null, null)} />
    </>
  );
}
```

## Cập nhật

Chỉ mở form sau khi tải đúng bản ghi và đủ quyền. Dùng ID cho `key` để bản nháp có cùng vòng đời với đối tượng sửa. Mẫu dùng PUT với trường name duy nhất được phép ghi. Không gửi toàn bộ DTO về API.

<!-- example: src/app/mdm/product/[id]/update/page.tsx -->
```tsx
import { ProductForm } from '@/modules/mdm/features/product/client';
import { productPage } from '@/server/product-page';
import { products } from '@/server/products';
import { saveProduct } from '../../actions';

export default async function Update({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await productPage(async () => {
    const { service } = await products('write');
    return service.detail(id);
  });
  return (
    <>
      <h1>Cập nhật sản phẩm</h1>
      <ProductForm key={id} initialName={product.name} saveAction={saveProduct.bind(null, id)} />
    </>
  );
}
```

## Sau khi lưu

Mẫu chọn quay về detail bằng ID đã xác nhận. Gọi [revalidatePath](caching.md) trước `redirect`, đặt redirect ngoài catch vì chuyển hướng dùng tín hiệu điều khiển của framework. Lỗi giữ form và nội dung nhập. Khóa submit khi pending chỉ hỗ trợ UX. Với ghi có thể gây trùng, dùng idempotency phía API và xử lý xung đột phiên bản theo nghiệp vụ. Không tự gửi lại sau timeout có kết quả chưa rõ.

Xem [Mutating data](https://nextjs.org/docs/app/getting-started/mutating-data).

## Nghiệm thu

- [ ] Tạo mới và sửa dùng chung form nhưng gọi đúng phương thức.
- [ ] Thu hồi quyền khi form đang mở chặn ghi, bản nháp còn nguyên.
- [ ] Lưu thành công mở đúng detail và danh sách phản ánh dữ liệu mới.
