# Bảng dữ liệu và cập nhật lạc quan

## Bộ lọc từ URL

Dữ liệu trong [bảng](rendering.md#danh-sách-theo-url) và tổng chính thức thuộc Server Component. Form GET hoạt động cả khi chưa có JavaScript, giữ sort và bỏ trang cũ. Chỉ dùng client query để xem trước số kết quả cho từ khóa chưa áp dụng. Hoãn truy vấn khi còn gõ. Hủy request cũ khi thay từ khóa hoặc rời trang và bỏ kết quả về muộn.

<!-- example: src/app/mdm/product/product-search.tsx -->
```tsx
'use client';
import { useEffect, useState } from 'react';

type Props = { initial: string; sort: string; scope: string };

export function ProductSearch({ initial, sort, scope }: Props) {
  const [term, setTerm] = useState(initial);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    const q = term.trim();
    if (!q || q === initial) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/product/preview?q=' + encodeURIComponent(q), {
          cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
          headers: { 'X-View-Scope': scope },
        });
        if (!res.ok) throw new Error();
        const { total } = await res.json();
        if (!Number.isSafeInteger(total) || total < 0) throw new Error();
        if (!controller.signal.aborted) setPreview('Tìm thấy ' + total + ' sản phẩm');
      } catch {
        if (!controller.signal.aborted) setPreview('Không thể xem trước. Có thể lọc trực tiếp.');
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [term, initial, scope]);

  return <form method="get" action="/mdm/product" role="search">
    <input type="hidden" name="sort" value={sort} />
    <label>Tìm theo tên <input name="q" type="search" maxLength={80} value={term}
      onChange={event => { setPreview(''); setTerm(event.target.value); }} /></label>
    <button>Lọc</button>
    <p role="status">{preview}</p>
  </form>;
}
```

## Truy vấn xem trước

Handler chỉ trả tổng. Đối chiếu phiên và từ chối yêu cầu từ vùng giao diện cũ. Phân biệt kết quả bằng 0 với lỗi tải. Mẫu dùng endpoint đếm riêng, truyền tín hiệu hủy từ handler tới fetch upstream. Truy vấn SQLite đồng bộ đã bắt đầu vẫn chạy tới hết. Đặt giới hạn tần suất tại server. Với danh sách lớn và duyệt tuần tự, dùng cursor theo cặp giá trị sort và ID. Khi cần nhảy tới trang bất kỳ, giữ offset và đo chi phí đếm, chỉ mục và offset sâu.

<!-- example: src/app/api/product/preview/route.ts -->
```ts
import { ProductError, productQuery } from '@/modules/mdm/features/product';
import { products } from '@/server/products';

const headers = { 'Cache-Control': 'private, no-store' };
export async function GET(request: Request) {
  const terms = new URL(request.url).searchParams.getAll('q');
  if (terms.length !== 1 || !terms[0].trim() || terms[0].length > 80) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const { service, scope } = await products('read', request.signal);
    if (request.headers.get('X-View-Scope') !== scope) return new Response(null, { status: 409, headers });
    const total = await service.count(productQuery({ q: terms[0] }), request.signal);
    return Response.json({ total }, { headers });
  } catch (error) {
    const status = error instanceof ProductError && [401, 403].includes(error.status) ? error.status : 502;
    return new Response(null, { status, headers });
  }
}
```

## Phản hồi tức thời

Đánh dấu yêu thích là thao tác nhỏ có thể hoàn tác. Cập nhật giao diện ngay khi bấm, khóa nút lúc chờ rồi xác nhận theo kết quả server. Khi ghi lỗi, trả về trạng thái đã xác nhận và thông báo cho người dùng. Nếu chưa rõ kết quả, tải lại bản ghi trước khi dựa vào giá trị đó.

<!-- example: src/app/mdm/product/favorite.tsx -->
```tsx
'use client';
import { useOptimistic, useState, useTransition } from 'react';

export function Favorite({ initial, save }: {
  initial: boolean; save: (value: boolean) => Promise<boolean>;
}) {
  const [confirmed, setConfirmed] = useState(initial);
  const [starred, setStarred] = useOptimistic(confirmed);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  return <>
    <button disabled={pending} aria-pressed={starred} onClick={() => {
      setError('');
      start(async () => {
        setStarred(!starred);
        try {
          if (!await save(!starred)) throw new Error();
          setConfirmed(!starred);
        } catch { setError('Chưa xác nhận được yêu thích. Tải lại để đối chiếu.'); }
      });
    }}>Yêu thích</button>
    {error && <p role="alert">{error}</p>}
  </>;
}
```

## Xác nhận phía server

Gửi giá trị đích thay vì yêu cầu đảo trạng thái. Server kiểm lại phiên, quyền và ID. API lưu theo người dùng. Không hiển thị thành công lạc quan cho thanh toán hoặc duyệt giao dịch.

<!-- example: src/app/mdm/product/favorite-action.ts -->
```ts
'use server';
import { revalidatePath } from 'next/cache';
import { products } from '@/server/products';

export async function setFavorite(scope: string, id: string, value: boolean) {
  try {
    const current = await products('write');
    if (current.scope !== scope || typeof value !== 'boolean') return false;
    await current.service.star(id, value);
    revalidatePath('/mdm/product/' + id);
    return true;
  } catch { return false; }
}
```

## Nghiệm thu

- [ ] Mở lại URL vẫn thấy đúng từ khóa và sort.
- [ ] Truy vấn cũ về sau không thay đổi số mới.
- [ ] Yêu thích phản hồi ngay, hoàn tác khi lỗi và giữ kết quả sau khi tải lại.
