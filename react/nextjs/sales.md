# Tạo và duyệt đơn

## Ranh giới ứng dụng

Xem [kiểm thử tích hợp với NestJS và PostgreSQL](../../nestjs/testing.md#hai-giao-diện) để kiểm chứng cùng một đơn từ cả Next.js và Angular. Mở `/sales/order` để lập đơn hoặc mở `/sales/order?order=<uuid>` từ liên kết đã lưu. Người lập chỉ đọc đơn của mình. Người duyệt thuộc cùng tenant đọc đơn đã gửi, không duyệt đơn do chính mình lập. Host cấp quyền Sales riêng với quyền sửa Product. Khi dùng cho nghiệp vụ có phân công, bổ sung điều kiện người được giao vào truy vấn backend.

Máy chủ chỉ nhận đường dẫn từ các adapter bên dưới. Cookie phiên HttpOnly kết thúc tại biên server. Backend cấp danh sách khách hàng, bảng giá và tồn kho cùng phạm vi phiên. Phạm vi chỉ giúp phát hiện tab cũ. API tự quyết định quyền. Không chuyển token vào component.

<!-- example: src/server/sales.ts -->
```ts
import 'server-only';
import { cookies } from 'next/headers';
import { validOrderId } from '@/modules/sales/order';

export async function sales(path: string, scope?: string, body?: string) {
  const token = (await cookies()).get('session')?.value;
  if (!token || !/^[\w.-]{1,256}$/.test(token)) return new Response(null, { status: 401 });
  // directory, directory?order=<id>, <id> or <id>/history
  if (path !== 'directory' && !validOrderId(path.replace(/^directory\?order=|\/history$/, ''))) throw new Error('Invalid order path');
  const headers = new Headers({ Authorization: 'Bearer ' + token });
  if (scope) headers.set('X-View-Scope', scope);
  if (body) headers.set('Content-Type', 'application/json');
  return fetch(new URL('/sales/' + path, process.env.PRODUCT_API_ORIGIN), {
    method: body ? 'PUT' : 'GET', headers, body, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
}
```

## Dữ liệu chính và lịch sử

Đọc quyền và bản ghi trước khi stream. Dùng DTO đã kiểm tra, giới hạn danh mục tra cứu ở 500 sản phẩm có giá trong mẫu. Khi mở đơn đã lưu, gửi kèm mã đơn để [danh mục](../../nestjs/persistence.md#tra-cứu-mdm) luôn có khách hàng và mặt hàng của đơn. Với danh mục lớn, thay bằng tìm kiếm theo trang. Đặt lịch sử trong Suspense riêng để lỗi lịch sử không làm mất form. Lịch sử chỉ có phiên bản, thao tác và thời điểm. Màn hình tương tác cần JavaScript.

<!-- example: src/app/sales/order/page.tsx -->
```tsx
import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { PrivateView } from '@/app/private-view';
import { blankOrder, readCatalog, readOrder, validOrderId } from '@/modules/sales/order';
import { sales } from '@/server/sales';
import { Editor } from './editor';

async function load(path: string, scope?: string) {
  const response = await sales(path, scope);
  if (response.status === 401) redirect('/access?reason=session');
  if (response.status === 403 || response.status === 409) redirect('/access?reason=denied');
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error('Sales unavailable');
  return response.json();
}

async function History({ id, scope }: { id: string; scope: string }) {
  try {
    const result = await sales(id + '/history', scope);
    if (!result.ok) throw new Error();
    const rows = await result.json();
    if (!Array.isArray(rows)) throw new Error();
    const labels = { save: 'Lưu nháp', submit: 'Gửi duyệt', approve: 'Duyệt đơn', reject: 'Trả lại đơn' };
    return <ol aria-label="Lịch sử">{rows.map(row => {
      if (!Number.isSafeInteger(row.version) || !Object.hasOwn(labels, row.action)) throw new Error();
      return <li key={row.version}>v{row.version} · {labels[row.action as keyof typeof labels]}</li>;
    })}</ol>;
  } catch { return <p>Chưa tải được lịch sử.</p>; }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const id = (await searchParams).order;
  if (id !== undefined && !validOrderId(id)) notFound();
  const catalog = readCatalog(await load(id ? 'directory?order=' + id : 'directory'));
  if (!id && catalog.role !== 'author') redirect('/access?reason=denied');
  const initial = id ? readOrder(await load(id, catalog.scope), id) : blankOrder(crypto.randomUUID());
  return <PrivateView scope={catalog.scope}>
    <Editor key={catalog.scope + ':' + initial.id} catalog={catalog} initial={initial} />
    {id && <Suspense fallback={<p>Đang tải lịch sử…</p>}><History id={id} scope={catalog.scope} /></Suspense>}
  </PrivateView>;
}
```

## Đổi bước và lưu

Client truyền hàm ghi cho [form nhiều bước](../project-structure/order-editor.md). Mỗi thao tác mang ID đơn, phiên bản cơ sở và phạm vi phiên. Lưu nháp trước khi rời trang nếu cần truy cập từ máy khác. Sau timeout, thử lại nguyên lệnh cùng ID. Bản nháp đã lưu được mở lại bằng liên kết có mã đơn. Không đặt nội dung đơn hoặc tệp trong URL.

<!-- example: src/app/sales/order/editor.tsx -->
```tsx
'use client';
import { OrderForm } from '@/modules/sales/order-form';
import { persistOrder, type Catalog, type Order } from '@/modules/sales/order';

export function Editor({ catalog, initial }: { catalog: Catalog; initial: Order }) {
  return <OrderForm catalog={catalog} initial={initial} persist={persistOrder(catalog.scope)} />;
}
```

## Phê duyệt

Route Handler nhận JSON cùng origin, kiểm tra kiểu nội dung, độ dài và mã đơn. Áp hạn mức body ở gateway trước khi buffer. Cấu hình SITE_ORIGIN theo origin thật và proxy tin cậy. Backend kiểm lại tất cả dòng, giá, tệp và trạng thái. Duyệt lấy dữ liệu đã gửi trong DB. Giữ kho từng dòng, cập nhật phiên bản và thêm lịch sử trong một giao dịch. Khi thiếu một dòng, rollback toàn bộ. Nếu giá hoặc tồn đã đổi, người duyệt [trả đơn về nháp](../../nestjs/sales.md#trạng-thái-và-quyền) để người lập sửa. Mã 412 giữ bản nháp để đối chiếu. Tra X-Request-ID của phản hồi trong log và sự kiện audit. ID do upstream cấp, không nhận giá trị caller tự chọn.

<!-- example: src/app/api/sales/[id]/route.ts -->
```ts
import { sales } from '@/server/sales';
import { readOrder, validOrderId } from '@/modules/sales/order';

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const headers = new Headers({ 'Cache-Control': 'private, no-store' });
  const fail = (status: number) => new Response(null, { status, headers });
  const scope = request.headers.get('X-View-Scope');
  const origin = process.env.SITE_ORIGIN;
  if (!origin || request.headers.get('Origin') !== new URL(origin).origin || !scope ||
      !/^[\w-]{1,100}$/.test(scope)) return fail(403);
  if (!validOrderId(id)) return fail(404);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail(415);
  if (Number(request.headers.get('content-length')) > 98304) return fail(413);
  try {
    const body = await request.text();
    if (!body || new TextEncoder().encode(body).length > 98304) return fail(400);
    const response = await sales(id, scope, body);
    const requestId = response.headers.get('x-request-id');
    if (requestId && /^[a-f0-9-]{36}$/i.test(requestId)) headers.set('X-Request-ID', requestId);
    if (!response.ok) return fail(response.status);
    return Response.json(readOrder(await response.json(), id), { headers });
  } catch { return fail(502); }
}
```

## Nghiệm thu

- [ ] Mở trang trực tiếp, lưu nháp và mở lại từ URL. Dùng phiên thứ hai để duyệt.
- [ ] Mở và duyệt được đơn có mặt hàng nằm ngoài giới hạn danh mục.
- [ ] Gửi lại cùng lệnh không giữ kho hai lần. Sai tenant hoặc quyền không ghi được.
- [ ] Lịch sử lỗi vẫn dùng được màn hình chính. Khi thiếu kho, mọi dòng giữ nguyên.
