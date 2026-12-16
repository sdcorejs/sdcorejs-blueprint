# Phiên và phân quyền

## Tích hợp phía server

Sau khi xác minh phiên, gắn X-View-Scope vào request Product kế tiếp để backend từ chối tab cũ. Bản đọc SSR đầu tiên nhận scope và quyền qua X-Include-View.

Khi backend trả phạm vi phiên và quyền kèm phản hồi đã xác thực, dùng productView cho một lượt đọc danh sách hoặc chi tiết. API kiểm quyền trước khi đọc và trả X-View-Scope, X-Can-Write. Nếu API thiếu hợp đồng này, giữ bước đọc phiên riêng qua products. Kiểm tra lại sau hydration và ở từng đường ghi.

Application giữ địa chỉ API và cách xác thực. Module nhận transport có scope theo request. `PRODUCT_API_ORIGIN` phải là origin tin cậy do môi trường server đặt, HTTPS ở production. Cookie `session` là mã phiên opaque do hệ thống đăng nhập cấp. API xác thực mã, trả quyền đọc và ghi. Không tin role, tenant hoặc quyền do browser khai báo.

Mẫu dùng chính sách đơn giản gồm quyền đọc Product và quyền ghi bao gồm tạo, sửa. API tiếp tục kiểm tra quyền của bản ghi thuộc phiên trên mọi lần gọi. Consumer có quyền tạo và sửa riêng phải kiểm đúng tác vụ. Không dùng kiểm tra layout làm lớp bảo vệ duy nhất vì layout có thể được giữ qua chuyển trang.

<!-- example: src/server/products.ts -->
```ts
import 'server-only';
import { cookies } from 'next/headers';
import { createProductService, productId, ProductError } from '@/modules/mdm/features/product';

async function transport() {
  const token = (await cookies()).get('session')?.value;
  if (!token || !/^[\w.-]{1,256}$/.test(token)) throw new ProductError(401);
  const origin = process.env.PRODUCT_API_ORIGIN;
  if (!origin) throw new Error('Missing product API configuration');

  function send(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', 'Bearer ' + token);
    return fetch(new URL(path, origin), {
      ...init, headers, redirect: 'error', cache: 'no-store',
      signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
    });
  }

  return { send, token, origin };
}

// A single authenticated API read also describes the viewer for this render.
export async function productView<T>(load: (service: ReturnType<typeof createProductService>) => Promise<T>) {
  const { send } = await transport();
  let scope = '';
  let canWrite = false;
  const data = await load(createProductService(async (path, init) => {
    const headers = new Headers(init?.headers);
    headers.set('X-Include-View', '1');
    const response = await send(path, { ...init, headers });
    if (response.ok) {
      scope = response.headers.get('X-View-Scope') ?? '';
      canWrite = response.headers.get('X-Can-Write') === '1';
    }
    return response;
  }));
  if (!/^[\w-]{1,100}$/.test(scope)) throw new ProductError(502);
  return { data, canWrite, scope };
}

export async function products(access: 'read' | 'write', signal?: AbortSignal) {
  const { send, token, origin } = await transport();
  const response = await send('/session', { signal });
  if (!response.ok) throw new ProductError(response.status);
  const user: unknown = await response.json();
  if (!user || typeof user !== 'object' || !('read' in user) || user.read !== true) {
    throw new ProductError(403);
  }
  const canWrite = 'write' in user && user.write === true;
  if (access === 'write' && !canWrite) throw new ProductError(403);
  if (!('scope' in user) || typeof user.scope !== 'string'
      || !/^[\w-]{1,100}$/.test(user.scope)) throw new ProductError(502);
  async function events(id: string, signal: AbortSignal) {
    if (!productId(id)) throw new ProductError(404);
    return fetch(new URL('/products/' + id + '/events', origin), {
      headers: { Authorization: 'Bearer ' + token }, redirect: 'error',
      cache: 'no-store', signal,
    });
  }
  const scope = user.scope;
  const service = createProductService((path, init) => {
    const headers = new Headers(init?.headers);
    headers.set('X-View-Scope', scope);
    return send(path, { ...init, headers });
  });
  return { service, canWrite, scope, events };
}
```

## Quyền theo điểm vào

Mở URL, tải bổ sung qua handler và gọi Server Action là ba điểm vào độc lập. Mỗi điểm phải xác thực lại phiên. Dùng `server-only` tại biên chứa credential. Chỉ gửi DTO cần thiết và cờ hiển thị. Không truyền token, service hay lỗi gốc qua props.

Page chuyển đến hướng dẫn xác thực khi 401, thông báo từ chối khi 403 và gọi `notFound()` khi 404. Handler giữ mã HTTP. Action trả lỗi nghiệp vụ an toàn cho form. Nếu API cần giấu sự tồn tại của bản ghi, thống nhất cách dùng 403 hoặc 404 ở backend. Không ghi cookie hoặc payload nhạy cảm vào log.

<!-- example: src/server/product-page.ts -->
```ts
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { ProductError } from '@/modules/mdm/features/product';

export async function productPage<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ProductError) {
      if (error.status === 401) redirect('/access?reason=session');
      if (error.status === 403) redirect('/access?reason=denied');
      if (error.status === 404) notFound();
    }
    throw error;
  }
}
```

## Trang truy cập

Trang đích không phụ thuộc layout cần quyền. Mẫu chỉ giải thích trạng thái, chưa triển khai đăng nhập hoặc cấp phiên. Khi vận hành, dùng cookie HttpOnly, Secure, SameSite phù hợp, chính sách hết hạn và thu hồi của consumer.

<!-- example: src/app/access/page.tsx -->
```tsx
type Props = { searchParams: Promise<{ reason?: string }> };

export default async function Access({ searchParams }: Props) {
  const denied = (await searchParams).reason === 'denied';
  return <h1>{denied ? 'Bạn không có quyền truy cập' : 'Vui lòng đăng nhập'}</h1>;
}
```

Xem [Authentication](https://nextjs.org/docs/app/guides/authentication).

## Nghiệm thu

- [ ] URL trực tiếp và handler từ chối phiên thiếu quyền.
- [ ] Thu hồi quyền sau khi mở form vẫn chặn ghi.
- [ ] HTML, RSC payload và JSON không chứa credential hoặc trường riêng của upstream.
