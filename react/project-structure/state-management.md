# State và component

## Chọn chủ sở hữu

| Dữ liệu | Chủ sở hữu | Khi thay đổi |
| --- | --- | --- |
| Trang và sort | URL | Link mới để Back và reload giữ ngữ cảnh |
| Product đã lưu | API, server đọc | Sau ghi thành công làm mới đường dẫn cần thiết |
| Tên đang nhập | Form | Tách khỏi DTO, gắn với ID đang sửa |
| Pending và lỗi submit | Lần gọi action của form | Ngăn gửi lặp và giữ tên khi lỗi |
| Tồn kho theo yêu cầu | Component tra cứu | Đổi ID thì bỏ kết quả cũ |

Tính giá trị suy ra ngay khi render. Không chép props sang state để đồng bộ bằng Effect. Chỉ dùng Effect cho đồng bộ với hệ thống bên ngoài và dọn subscription, timer hoặc request khi cần. Dùng reducer khi các bước chuyển liên quan chặt. Chỉ thêm store khi nhiều nhánh thật sự cần phối hợp.

## Form dùng chung

Form nhận action từ cha. Với React độc lập, truyền hàm async gọi API của SPA. Với Next.js, truyền tham chiếu [Server Action](../nextjs/actions.md). Ô nhập có label, trạng thái gửi và lỗi được thông báo. Dùng `key` theo ID khi chuyển bản ghi để React khởi tạo lại bản nháp. Không mutate DTO hoặc xóa bản nháp khi API từ chối.

<!-- example: src/modules/mdm/features/product/components/product-form.tsx -->
```tsx
import { useActionState, useState } from 'react';
import type { SaveState } from '../services/product.model';

type Props = {
  initialName: string;
  saveAction: (previous: SaveState, data: FormData) => Promise<SaveState>;
};

export function ProductForm({ initialName, saveAction }: Props) {
  const [name, setName] = useState(initialName);
  const [state, submit, pending] = useActionState(saveAction, { error: '' });
  return (
    <form action={submit} aria-busy={pending}>
      <label>
        Tên sản phẩm
        <input name="name" required maxLength={80} value={name}
          readOnly={pending} onChange={event => setName(event.target.value)} />
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu'}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

## Entry tương tác

Đặt chỉ thị ở entry được import từ Server Component. Các file được entry này import thuộc đồ thị client. Không re-export module server từ đây. Một thư viện đóng gói lại code cần giữ chỉ thị khi build.

<!-- example: src/modules/mdm/features/product/client.ts -->
```ts
'use client';

export { ProductForm } from './components/product-form';
export { StockCheck } from './components/stock-check';
```

## Dữ liệu tải khi bấm

Chỉ đọc tồn kho khi người dùng yêu cầu. Trạng thái ban đầu giống nhau trên server và browser. Khóa nút khi đang tải, giữ số 0, cho thử lại sau lỗi. Cha dùng `key` theo ID để kết quả cũ không thay đổi UI của sản phẩm khác. Với tìm kiếm liên tục cần thêm hủy request hoặc kiểm tra thứ tự phản hồi.

<!-- example: src/modules/mdm/features/product/components/stock-check.tsx -->
```tsx
import { useState } from 'react';

type State = 'idle' | 'loading' | 'error' | number;

export function StockCheck({ endpoint }: { endpoint: string }) {
  const [stock, setStock] = useState<State>('idle');
  async function check() {
    setStock('loading');
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const data: unknown = await response.json();
      if (!data || typeof data !== 'object' || !('quantity' in data)
          || typeof data.quantity !== 'number' || !Number.isSafeInteger(data.quantity)
          || data.quantity < 0) throw new Error();
      setStock(data.quantity);
    } catch {
      setStock('error');
    }
  }

  return (
    <section aria-label="Tồn kho">
      <button type="button" disabled={stock === 'loading'} onClick={check}>
        {stock === 'error' ? 'Thử lại' : 'Kiểm tra tồn kho'}
      </button>
      <p role="status">
        {typeof stock === 'number' ? 'Còn ' + stock + ' sản phẩm' :
          stock === 'loading' ? 'Đang kiểm tra…' :
          stock === 'error' ? 'Không thể tải tồn kho.' : ''}
      </p>
    </section>
  );
}
```

## Bảo vệ bản nháp

Xác định dirty so với bản đã lưu, kể cả trường hợp đổi rồi hoàn tác. Nếu cần bảo vệ, kiểm tra riêng Link nội bộ, điều hướng bằng code, Back/Forward và unload. `onNavigate` chỉ xử lý điều hướng qua Link phù hợp. `beforeunload` do browser quản lý. Không coi hai API này là bảo đảm cho mọi đường rời trang. Cân nhắc khôi phục draft theo user và ID khi chính sách dữ liệu cho phép. Mẫu chỉ giữ draft khi submit lỗi.

## Nghiệm thu

- [ ] Tên nhập còn nguyên sau khi lưu lỗi và có thể gửi lại.
- [ ] Đổi sản phẩm không giữ giá trị tồn kho trước đó.
- [ ] Điều khiển dùng được bằng bàn phím và có tên truy cập.
