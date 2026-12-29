# React SPA với Vite và React Router

## Điểm vào trình duyệt

Dùng SPA cho ứng dụng đặt tương tác trên trình duyệt làm trọng tâm và không cần nội dung theo request trong HTML đầu. Cần JavaScript để đọc màn hình nghiệp vụ. Host phục vụ `index.html` khi mở thẳng URL giao diện. Không rewrite API hoặc asset lỗi sang HTML. Host gắn React vào `#root`, quản lý điều hướng, trạng thái chờ và trang lỗi. Đặt component theo vòng đời feature. Khi host đổi phiên, phát `auth-change` để hủy state và quyền cũ ở tab khác, đồng thời tải lại tab hiện tại.

<!-- example: src/spa/main.tsx -->
```tsx
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, Outlet, useNavigation, useRouteError } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ProductError } from '../modules/mdm/features/product';
import { list, detail, editor } from './loaders';
import { ProductList, ProductDetail, Editor } from './pages';

function Shell() {
  const navigation = useNavigation();
  return <>
    <nav><Link to="/mdm/product">Sản phẩm</Link></nav>
    <main>{navigation.state !== 'idle' && <p role="status">Đang tải…</p>}<Outlet /></main>
  </>;
}

function Problem() {
  const error = useRouteError();
  const status = error instanceof ProductError ? error.status : 500;
  return <main>
    <h1>{status === 401 ? 'Vui lòng đăng nhập' : status === 403 ? 'Bạn không có quyền' :
      status === 404 ? 'Không tìm thấy sản phẩm' : 'Không thể tải sản phẩm'}</h1>
    <button onClick={() => location.reload()}>Tải lại</button>
  </main>;
}

const router = createBrowserRouter([{
  path: '/mdm/product', Component: Shell, ErrorBoundary: Problem,
  HydrateFallback: () => <p role="status">Đang tải…</p>,
  children: [
    { index: true, loader: list, Component: ProductList },
    { path: 'create', loader: editor, Component: Editor },
    { path: ':id/update', loader: editor, Component: Editor },
    { path: ':id', loader: detail, Component: ProductDetail },
    { path: '*', Component: () => <h1>Không tìm thấy trang</h1> },
  ],
}]);

const root = createRoot(document.getElementById('root')!);
function resetSession() {
  root.unmount();
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('product:')) sessionStorage.removeItem(key);
    }
  } finally { location.replace('/mdm/product'); }
}
if (typeof BroadcastChannel === 'function') {
  const channel = new BroadcastChannel('auth-change');
  channel.onmessage = resetSession;
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
root.render(<RouterProvider router={router} />);
```

## Loader và phiên

Loader dùng `request.signal` để hủy lượt đọc bị thay thế. Dùng cookie HttpOnly cùng origin qua BFF. BFF kiểm tra nguồn request ghi, đối chiếu scope với phiên còn hiệu lực và chuyển credential cho API ở server. API vẫn phải kiểm quyền ở từng endpoint. Không đưa token vào state, URL hoặc bundle. Khi lưu, tạo transport có timeout riêng vì hủy điều hướng không chứng minh lệnh ghi chưa thực hiện.

<!-- example: src/spa/loaders.ts -->
```ts
import { redirect, type LoaderFunctionArgs } from 'react-router';
import { createProductService, productFilter, productQuery, ProductError } from '../modules/mdm/features/product';

export function productClient(scope: string, signal?: AbortSignal) {
  return createProductService((path, init) => {
    const headers = new Headers(init?.headers);
    headers.set('X-View-Scope', scope);
    const timeout = AbortSignal.timeout(8000);
    return fetch('/api' + path, { ...init, cache: 'no-store', headers,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  });
}

async function viewer(request: Request) {
  const response = await fetch('/api/session', { cache: 'no-store',
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]) });
  if (!response.ok) throw new ProductError(response.status);
  const data = await response.json();
  if (data?.read !== true) throw new ProductError(403);
  if (typeof data.scope !== 'string' || !/^[\w-]{1,100}$/.test(data.scope)) throw new ProductError(502);
  return { scope: data.scope as string, canWrite: data.write === true };
}

export async function list({ request }: LoaderFunctionArgs) {
  const user = await viewer(request);
  const params = new URL(request.url).searchParams;
  const one = (field: string) => params.getAll(field).length === 1 ? params.get(field)! : undefined;
  const q = productFilter(one('q'));
  const query = productQuery({ page: one('page'), q, sort: one('sort') });
  const data = await productClient(user.scope, request.signal).list(query);
  const page = query.pageNumber! + 1;
  const last = Math.max(1, Math.ceil(data.total / query.pageSize!));
  const sort = query.orders![0].direction === 'DESC' ? 'desc' : 'asc';
  if (page > last) throw redirect('?' + new URLSearchParams({ page: String(last), q, sort }));
  return { ...user, ...data, page, last, q, sort };
}

export async function detail({ params, request }: LoaderFunctionArgs) {
  const user = await viewer(request);
  const product = await productClient(user.scope, request.signal).detail(params.id!);
  return { ...user, product };
}

export async function editor({ params, request }: LoaderFunctionArgs) {
  const user = await viewer(request);
  if (!user.canWrite) throw new ProductError(403);
  const product = params.id ? await productClient(user.scope, request.signal).edit(params.id) : null;
  return { ...user, product };
}
```

## Tái sử dụng feature

Giữ query đã áp dụng trong URL. Dùng form, DTO, service, kiểm tra tồn kho từ Foundation. Với tạo mới, giữ cùng khóa khi phục hồi draft. Với sửa, dùng phiên bản được tải cùng bản ghi. Khi xung đột, khóa ghi và cho phép đối chiếu ở tab mới nếu không đọc được tên hiện tại. Sau khi lưu, form xóa draft và mở URL chi tiết. Không dùng Server Action trong SPA.

Đặt liên kết Tạo sản phẩm trên danh sách và Cập nhật trên chi tiết ở bên phải dưới tiêu đề. Form dùng chung giữ Lưu ở cuối nhóm nút.

<!-- example: src/spa/pages.tsx -->
```tsx
import { Link, Form, useLoaderData } from 'react-router';
import { ProductForm, StockCheck } from '../modules/mdm/features/product/client';
import { ProductError, productName, type SaveState } from '../modules/mdm/features/product';
import { productClient, type list, type detail, type editor } from './loaders';

export function ProductList() {
  const { items, total, canWrite, q, sort, page, last } = useLoaderData<typeof list>();
  const href = (n: number, direction = sort) =>
    '?' + new URLSearchParams({ q, sort: direction, page: String(n) });
  return <>
    <h1>Danh sách sản phẩm</h1>
    {canWrite && <div style={{ textAlign: 'right' }}><Link to="create">Tạo sản phẩm</Link></div>}
    <Form method="get" key={q}>
      <label>Tìm theo tên <input name="q" type="search" maxLength={80} defaultValue={q} /></label>
      <input type="hidden" name="sort" value={sort} />
      <button>Lọc</button>
    </Form>
    <Link to={href(1, sort === 'asc' ? 'desc' : 'asc')}>Đảo thứ tự</Link>
    <p>{total} sản phẩm</p>
    <ul>{items.map(p => <li key={p.id}><Link to={p.id}>{p.name}</Link></li>)}</ul>
    {page > 1 && <Link to={href(page - 1)}>Trang trước</Link>}
    <span> Trang {page} </span>
    {page < last && <Link to={href(page + 1)}>Trang sau</Link>}
  </>;
}

export function ProductDetail() {
  const { scope, product, canWrite } = useLoaderData<typeof detail>();
  return <>
    <h1>{product.name}</h1>
    {canWrite && <div style={{ textAlign: 'right' }}><Link to="update">Cập nhật</Link></div>}
    <StockCheck key={scope + product.id} scope={scope} endpoint={'/api/products/' + product.id + '/stock'} />
  </>;
}

export function Editor() {
  const { scope, product } = useLoaderData<typeof editor>();
  const key = 'product:' + scope + ':' + (product ? product.id + ':' + product.version : 'create');
  async function saveAction(_: SaveState, form: FormData): Promise<SaveState> {
    const name = productName(form.get('name'));
    if (!name) return { invalidName: true, error: 'Nhập tên từ 1 đến 80 ký tự.' };
    const service = productClient(scope);
    try {
      const intent = product ? { id: product.id, version: product.version }
        : { id: null, key: String(form.get('intent')) };
      const saved = await service.save(intent, name);
      return { error: '', savedId: saved.id };
    } catch (error) {
      if (error instanceof ProductError) {
        if (error.status === 401 || error.status === 403) return { error: 'Phiên hoặc quyền đã thay đổi.' };
        if (error.status === 409) return { error: 'Đối chiếu ý định tạo và phiên hiện tại.' };
        if (product && error.status === 412) {
          const latest = await service.detail(product.id).catch(() => null);
          return { error: 'Sản phẩm đã thay đổi.', conflict: { id: product.id, name: latest?.name } };
        }
      }
      return { error: 'Chưa xác nhận được kết quả lưu.' };
    }
  }
  return <>
    <h1>{product ? 'Cập nhật sản phẩm' : 'Tạo sản phẩm'}</h1>
    <ProductForm key={key} draftKey={key} initialName={product?.name ?? ''}
      createKey={product ? undefined : crypto.randomUUID()} detailPath="/mdm/product/" saveAction={saveAction} />
  </>;
}
```

## Nghiệm thu

- [ ] Cài riêng và build SPA không có Next.js. Deep link và reload được phục vụ từ host.
- [ ] Bộ lọc, phân trang, điều hướng, phiên đọc và phiên ghi hoạt động với HTTP thật trên loopback.
- [ ] Đổi route hủy loader cũ. Sau khi lưu thành công, chi tiết hiện đúng dữ liệu.
