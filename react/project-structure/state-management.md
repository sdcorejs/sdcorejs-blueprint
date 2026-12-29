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

Form nhận action từ cha. Gắn lỗi trường với ô nhập qua aria-describedby. Khi xung đột, hiển thị dữ liệu mới và khóa thao tác ghi đến khi người dùng đối chiếu. Nếu lấy tên mới thất bại, giữ khóa ghi và cho phép mở detail trong tab khác để kiểm tra. Với React độc lập, truyền hàm async gọi API của SPA. Với Next.js, truyền tham chiếu [Server Action](../nextjs/actions.md). Ô nhập có label, trạng thái gửi và lỗi được thông báo. Dùng `key` theo ID khi chuyển bản ghi để React khởi tạo lại bản nháp. Không mutate DTO hoặc xóa bản nháp khi API từ chối.

Căn nhóm nút về bên phải trên hàng riêng. Khi có thay đổi, đặt Bỏ bản nháp trước Lưu để nút gửi form ở cuối nhóm trong cả bố cục và thứ tự Tab.

<!-- example: src/modules/mdm/features/product/components/product-form.tsx -->
```tsx
import { useActionState, useEffect, useId, useState } from 'react';
import type { SaveState } from '../services/product.model';

type Props = {
  initialName: string;
  draftKey: string;
  createKey?: string;
  detailPath: string;
  saveAction: (previous: SaveState, data: FormData) => Promise<SaveState>;
};

export function ProductForm(props: Props) {
  // Keep the original version, action and draft together until this editor unmounts.
  const [{ initialName, draftKey, createKey, detailPath, saveAction }] = useState(props);
  const [state, submit, pending] = useActionState(saveAction, { error: '' });
  const [name, setName] = useState(state.submitted ?? initialName);
  const [intent, setIntent] = useState(state.intent ?? createKey);
  const [older, setOlder] = useState<{ key: string; name: string; version: number }[]>([]);
  const [storageError, setStorageError] = useState(false);
  const message = useId();
  const [discarding, setDiscarding] = useState(false);
  const dirty = name !== initialName && !state.savedId;

  useEffect(() => {
    try {
      if (!createKey) {
        const prefix = draftKey.slice(0, draftKey.lastIndexOf(':') + 1);
        const version = Number(draftKey.slice(prefix.length));
        const previous = Object.keys(sessionStorage).flatMap(key => {
          if (!key.startsWith(prefix)) return [];
          const v = Number(key.slice(prefix.length));
          if (!Number.isSafeInteger(v) || v < 1 || v >= version) return [];
          try {
            const value = JSON.parse(sessionStorage.getItem(key) ?? 'null');
            if (typeof value?.name === 'string' && value.name.length <= 80) return [{ key, version: v, name: value.name }];
          } catch { /* Ignore a damaged draft without blocking the current one. */ }
          return [];
        });
        setOlder(previous.sort((a, b) => b.version - a.version));
      }
      const saved = sessionStorage.getItem(draftKey);
      if (!saved) return;
      const draft = JSON.parse(saved);
      if (typeof draft.name !== 'string' || draft.name.length > 80) return;
      if (createKey && typeof draft.intent === 'string') setIntent(draft.intent);
      setName(draft.name);
    } catch { setStorageError(true); }
  }, [draftKey, createKey]);

  useEffect(() => {
    if (!dirty) return;
    function confirmExit(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', confirmExit);
    return () => window.removeEventListener('beforeunload', confirmExit);
  }, [dirty]);

  useEffect(() => {
    if (discarding) window.location.reload();
  }, [discarding]);

  useEffect(() => {
    if (!state.savedId) return;
    try { sessionStorage.removeItem(draftKey); } catch { /* storage unavailable */ }
    window.location.replace(detailPath + encodeURIComponent(state.savedId));
  }, [state.savedId, detailPath, draftKey]);

  function edit(value: string) {
    setName(value);
    try {
      if (value === initialName) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ name: value, intent }));
    } catch { setStorageError(true); }
  }

  if (state.savedId) return <a href={detailPath + state.savedId}>Xem sản phẩm đã lưu</a>;
  return (
    <form action={submit} aria-busy={pending} data-unsaved={dirty}>
      {intent && <input type="hidden" name="intent" value={intent} />}
      <label>
        Tên sản phẩm
        <input name="name" required maxLength={80} value={name}
          aria-invalid={state.invalidName || undefined} aria-describedby={state.error ? message : undefined}
          readOnly={pending} onChange={event => edit(event.target.value)} />
      </label>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
        {dirty && !state.conflict && <button type="button" disabled={pending} onClick={() => edit(initialName)}>Bỏ bản nháp</button>}
        <button type="submit" disabled={pending || !!state.conflict}>{pending ? 'Đang lưu…' : 'Lưu'}</button>
      </div>
      {older.map(draft => <section key={draft.key} aria-label="Đối chiếu bản nháp">
        <p>Bản nháp v{draft.version} · {draft.name}</p>
        <p>Giá trị khi mở · {initialName}</p>
        <button type="button" disabled={pending || !!state.conflict} onClick={() => edit(draft.name)}>
          Dùng tên từ bản nháp v{draft.version}
        </button>
        <button type="button" disabled={pending} onClick={() => {
          try {
            sessionStorage.removeItem(draft.key);
            setOlder(items => items.filter(item => item.key !== draft.key));
          } catch { setStorageError(true); }
        }}>Xóa bản nháp v{draft.version}</button>
      </section>)}
      {storageError && <p role="status">Không thể khôi phục bản nháp sau khi rời trang.</p>}
      {state.error && <p id={message} role="alert">{state.error}</p>}
      {state.conflict && <section>
        {state.conflict.name ? <p>Phiên bản mới nhất: {state.conflict.name}</p> :
          <p>Chưa đọc được phiên bản mới. <a href={detailPath + state.conflict.id}
            target="_blank" rel="noopener noreferrer">Đối chiếu ở tab mới</a></p>}
        <noscript><a href={detailPath + state.conflict.id + '/update'}>Tải lại sau khi sao chép bản nháp</a></noscript>
        <button type="button" onClick={() => {
          edit(initialName);
          setDiscarding(true);
        }}>Bỏ bản nháp và tải phiên bản mới</button>
      </section>}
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

export function StockCheck({ endpoint, scope }: { endpoint: string; scope: string }) {
  const [stock, setStock] = useState<State>('idle');
  async function check() {
    setStock('loading');
    try {
      const response = await fetch(endpoint, {
        cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'X-View-Scope': scope },
      });
      if (response.status === 409) { window.location.reload(); return; }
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

Xác định dirty so với bản đã lưu, kể cả trường hợp đổi rồi hoàn tác. Nếu cần bảo vệ, kiểm tra riêng Link nội bộ, điều hướng bằng code, Back/Forward và unload. `onNavigate` chỉ xử lý điều hướng qua Link phù hợp. `beforeunload` do browser quản lý. Không coi hai API này là bảo đảm cho mọi đường rời trang. Cân nhắc khôi phục draft theo user và ID khi chính sách dữ liệu cho phép. Mẫu lưu tên và khóa tạo trong `sessionStorage` theo phạm vi phiên, ID và phiên bản cho dữ liệu được phép lưu cục bộ. Khôi phục sau điều hướng cùng tab. Khi lưu thành công, hoàn tác hoặc bỏ bản nháp, xóa khóa đó. Khi đổi phiên, xóa toàn bộ khóa của feature. Dùng `data-unsaved` để host hỏi trước khi đăng xuất chủ động. Khi kết thúc phiên, gỡ form trước khi điều hướng để không hiện hộp thoại unload sau khi phiên đã bị thu hồi. Không lưu secret hoặc nội dung nhạy cảm vào storage. Với dữ liệu nhạy cảm, dùng kho bản nháp có xác thực phía server. Khi phiên bản đã thay đổi, hiển thị riêng các bản nháp cũ cùng phiên và ID. Chỉ sao chép giá trị khi người dùng chọn, giữ phiên bản hiện hành làm điều kiện ghi. Cho phép xóa từng bản cũ.

## Nghiệm thu

- [ ] Rời form và mở lại cùng bản ghi, cùng phiên bản vẫn thấy bản nháp.
- [ ] Tên nhập còn nguyên sau khi lưu lỗi và có thể gửi lại.
- [ ] Đổi sản phẩm không giữ giá trị tồn kho trước đó.
- [ ] Điều khiển dùng được bằng bàn phím và có tên truy cập.
