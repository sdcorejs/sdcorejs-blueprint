# Tạo và cập nhật với Server Actions

## Kiểm tra lại khi ghi

Xóa mềm cần xác nhận, kiểm tra phiên tại Server Action và quyền tại [NestJS](../../nestjs/product.md). Gửi phiên bản đã xem, giữ nguyên trang khi gặp lỗi 412. Chỉ chuyển về danh sách sau phản hồi 204.

Dùng Server Action cho thao tác ghi gắn với form của ứng dụng. Khi cần hợp đồng HTTP cho client khác, dùng Route Handler với chính sách tương ứng. Không tin dữ liệu bind, state trước đó hay FormData. Kiểm tra quyền, ID và tên tại server. Tách quyền tạo với quyền sửa nếu consumer phân biệt hai thao tác.

<!-- example: src/app/mdm/product/actions.ts -->
```ts
'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ProductError, productId, productName, type SaveState } from '@/modules/mdm/features/product';
import { products } from '@/server/products';

export async function saveProduct(
  scope: string, id: string | null, version: number, _previous: SaveState, data: FormData,
): Promise<SaveState> {
  let savedId: string;
  const name = productName(data.get('name'));
  const key = data.get('intent');
  const retryKey = id === null && typeof key === 'string' && /^[a-f0-9-]{36}$/i.test(key) ? key : undefined;
  try {
    const { service, scope: current } = await products('write');
    if (current !== scope) return { error: 'Phiên đã thay đổi. Hãy tải lại.' };
    if (id !== null && !productId(id)) return { error: 'Mã định danh không hợp lệ.' };
    if (!name) return { intent: retryKey, invalidName: true, error: 'Nhập tên từ 1 đến 80 ký tự.' };
    if (id === null && !retryKey) return { error: 'Thiếu khóa tạo sản phẩm.' };
    const intent = id === null ? { id, key: String(key) } : { id, version };
    try {
      savedId = (await service.save(intent, name)).id;
    } catch (error) {
      if (id && error instanceof ProductError && error.status === 412) {
        const latest = await service.detail(id).catch(() => null);
        return { submitted: name, conflict: { id, name: latest?.name }, error: 'Sản phẩm đã thay đổi. Đối chiếu trước khi lưu.' };
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof ProductError) {
      if (error.status === 401) return { error: 'Phiên đã hết hạn.' };
      if (error.status === 403) return { error: 'Bạn không có quyền lưu.' };
      if (error.status === 409) return { submitted: name ?? '', intent: retryKey, error: 'Yêu cầu trước đã lưu dữ liệu khác. Hãy kiểm tra lại.' };
      if (error.status === 404) return { error: 'Sản phẩm không còn tồn tại.' };
    }
    return { submitted: name ?? '', intent: retryKey, error: 'Chưa xác nhận được kết quả lưu. Hãy kiểm tra lại.' };
  }
  const detail = '/mdm/product/' + savedId;
  revalidatePath('/mdm/product');
  revalidatePath(detail);
  if (id !== null) revalidatePath(detail + '/update');
  return { error: '', savedId };
}

export async function archiveProduct(
  scope: string, id: string, version: number, _previous: string, data: FormData,
): Promise<string> {
  if (data.get('confirm') !== 'yes' || !productId(id)) return 'Hãy xác nhận xóa.';
  try {
    const current = await products('write');
    if (current.scope !== scope) return 'Phiên đã thay đổi. Hãy tải lại.';
    await current.service.archive(id, version);
  } catch (error) {
    return error instanceof ProductError && error.status === 412
      ? 'Sản phẩm đã thay đổi. Mở lại để đối chiếu.'
      : 'Chưa xác nhận xóa. Kiểm tra phiên, quyền và tồn kho.';
  }
  revalidatePath('/mdm/product');
  revalidatePath('/mdm/product/' + id);
  revalidatePath('/mdm/product/' + id + '/update');
  redirect('/mdm/product');
}
```

## Tạo mới

Server kiểm quyền trước khi hiển thị. Truyền tham chiếu action với ID null để tạo. Dùng cùng [ProductForm](../project-structure/state-management.md) cho hai màn. Không tự tạo ID ở client hoặc cho phép caller chọn tenant ghi.

<!-- example: src/app/mdm/product/create/page.tsx -->
```tsx
import { ProductForm } from '@/modules/mdm/features/product/client';
import { PrivateView } from '@/app/private-view';
import { productPage } from '@/server/product-page';
import { products } from '@/server/products';
import { saveProduct } from '../actions';

export default async function Create() {
  const { scope } = await productPage(() => products('write'));
  return (
    <PrivateView scope={scope}>
      <h1>Tạo sản phẩm</h1>
      <ProductForm key={scope} initialName="" draftKey={'product:' + scope + ':create'}
        createKey={crypto.randomUUID()} detailPath="/mdm/product/"
        saveAction={saveProduct.bind(null, scope, null, 0)} />
    </PrivateView>
  );
}
```

## Cập nhật

Chỉ mở form sau khi tải đúng bản ghi và đủ quyền. Dùng ID cho `key` để bản nháp có cùng vòng đời với đối tượng sửa. Mẫu dùng PUT với trường name duy nhất được phép ghi. Không gửi toàn bộ DTO về API.

<!-- example: src/app/mdm/product/[id]/update/page.tsx -->
```tsx
import { ProductForm } from '@/modules/mdm/features/product/client';
import { PrivateView } from '@/app/private-view';
import { productPage } from '@/server/product-page';
import { products } from '@/server/products';
import { saveProduct } from '../../actions';

export default async function Update({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { product, scope } = await productPage(async () => {
    const { service, scope } = await products('write');
    return { product: await service.edit(id), scope };
  });
  const draftKey = 'product:' + scope + ':' + id + ':' + product.version;
  return (
    <PrivateView scope={scope}>
      <h1>Cập nhật sản phẩm</h1>
      <ProductForm key={scope + ':' + id} initialName={product.name} draftKey={draftKey}
        detailPath="/mdm/product/" saveAction={saveProduct.bind(null, scope, id, product.version)} />
    </PrivateView>
  );
}
```

## Sau khi lưu

Mẫu chọn quay về detail bằng ID đã xác nhận. Gọi [revalidatePath](caching.md) rồi trả ID để form xóa draft và mở detail bằng `location.replace`. Khi tắt JavaScript, dùng link tới bản ghi vừa lưu. Lỗi giữ form và nội dung nhập. Khóa submit khi pending chỉ hỗ trợ UX.

Khi tạo, API lưu khóa theo tenant, người dùng và thao tác cùng kết quả trong một giao dịch. Với cùng khóa, trả lại ID cũ nếu nội dung khớp hoặc báo 409 nếu nội dung đã đổi.

Khi chưa xác nhận được kết quả tạo, trả khóa đã kiểm tra trong action state để HTML sau POST vẫn dùng cùng khóa. Khi JavaScript tắt, thử lại ngay trên form được trả về. Nếu mất cả tài liệu hoặc đóng tab, cần tra cứu kết quả ở server trước khi bắt đầu thao tác mới. Với xung đột, trả cả nội dung đã gửi và link tải bản hiện hành.

Với PUT, kiểm tra `If-Match` và tăng phiên bản trong một thao tác nguyên tử, báo 412 để giữ draft khi bản ghi đã đổi. Form hiển thị giá trị server bên cạnh bản nháp. Kể cả khi đọc lại thất bại, vẫn khóa lưu và cho đối chiếu ở tab mới. Người sửa có thể sao chép nội dung cần giữ trước khi chủ động bỏ bản nháp và tải phiên bản mới. Không tự gửi lại sau timeout có kết quả chưa rõ.

Xem [Mutating data](https://nextjs.org/docs/app/getting-started/mutating-data).

## Nghiệm thu

- [ ] Tắt JavaScript, thử lại sau 504 chỉ tạo một ID, còn 412 giữ được hai giá trị để đối chiếu.
- [ ] Tạo mới và sửa dùng chung form nhưng gọi đúng phương thức.
- [ ] Thu hồi quyền khi form đang mở chặn ghi, bản nháp còn nguyên.
- [ ] Lưu thành công mở đúng detail và danh sách phản ánh dữ liệu mới.
