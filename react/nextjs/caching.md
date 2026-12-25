# Cache và tính nhất quán

## Dữ liệu theo phiên

Mẫu dùng App Router với Cache Components tắt. Mọi fetch tới API riêng đi qua [transport server](authentication.md) có `cache: 'no-store'`. [Handler tồn kho](client-data.md) trả `Cache-Control: private, no-store`. Đây là hai lớp khác nhau. Không dùng cache dùng chung cho dữ liệu phụ thuộc phiên, quyền hoặc tenant chỉ theo ID sản phẩm.

Khi đổi tài khoản, xóa state riêng và làm mới cây route theo cơ chế auth của consumer. `no-store` của fetch server không tự xóa state React hay dữ liệu đã có trong bộ nhớ router. Với cache phía client, khóa cache phải bao gồm phạm vi người dùng và điều kiện truy vấn. Kiểm tra chuyển tài khoản trong cùng browser khi tích hợp đăng nhập thật.

## Vòng đời phiên

Application sở hữu PrivateView để Sales và Product kiểm tra phiên độc lập với quyền đọc từng module. API cấp `scope` công khai, ngẫu nhiên, đổi theo lần đăng nhập, tenant và quyền. Giá trị này chỉ để nhận biết thay đổi. Không dùng scope để cấp quyền. Host thông báo đổi phiên qua `BroadcastChannel` sau khi thay cookie. Trình duyệt không có BroadcastChannel vẫn kiểm tra lúc trở lại tab. Xác thực và phân quyền luôn thuộc server.

Cách hiển thị trong lúc đối chiếu phụ thuộc vào nguồn của nội dung đang có trên màn hình.

| Tình huống | Trong lúc đối chiếu | API không phản hồi |
| --- | --- | --- |
| Quay lại bằng history, khôi phục trang hoặc nhận thông báo đổi phiên | Ẩn vùng riêng, vì nội dung có thể thuộc phiên trước | Giữ ẩn và cho phép thử lại |
| Vừa mở trang hoặc trở lại tab | Kiểm tra ở nền, giữ nguyên form và focus | Báo lỗi cạnh form và cho phép thử lại |

Nếu phiên đã đổi, bỏ draft và tải lại tài liệu. Nếu phiên không đổi, nội dung đang nhập phải còn nguyên. Thử lại bằng cách gọi lại API phiên. Không tải lại tài liệu để thử lại, vì dòng hàng chưa lưu chỉ nằm trong bộ nhớ của form. Màn hình có dữ liệu cần che khi rời máy có thể ẩn cả lúc trở lại tab, nhưng phải trả focus về ô đang nhập.

<!-- example: src/app/api/session/route.ts -->
```ts
import { cookies } from 'next/headers';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  try {
    const token = (await cookies()).get('session')?.value;
    if (!token || !/^[\w.-]{1,256}$/.test(token)) return new Response(null, { status: 401, headers });
    const response = await fetch(new URL('/session', process.env.PRODUCT_API_ORIGIN), {
      headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401 || response.status === 403) return new Response(null, { status: response.status, headers });
    if (!response.ok) throw new Error();
    const { scope } = await response.json();
    if (typeof scope !== 'string' || !/^[\w-]{1,100}$/.test(scope)) throw new Error();
    return Response.json({ scope }, { headers });
  } catch { return new Response(null, { status: 503, headers }); }
}

export async function DELETE(request: Request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin' ||
      request.headers.get('X-Logout') !== '1') return new Response(null, { status: 403, headers });
  const jar = await cookies();
  const token = jar.get('session')?.value;
  if (token) {
    const res = await fetch(new URL('/session', process.env.PRODUCT_API_ORIGIN), {
      method: 'DELETE', headers: { Authorization: 'Bearer ' + token },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
    });
    if (!res.ok && res.status !== 401) return new Response(null, { status: 503, headers });
  }
  jar.delete('session');
  return new Response(null, { status: 204, headers });
}
```

Handler đăng xuất chỉ nhận same-origin từ browser có Fetch Metadata. Host giữ nguyên header này sau proxy và cookie gốc tại `/`. Khi đăng xuất, thu hồi phiên ở API trước khi xóa cookie. Nếu người dùng chủ động đăng xuất khi còn draft, xác nhận trước khi gọi API. Gỡ form trước khi chuyển trang để không hỏi lại sau khi thu hồi phiên. Đổi phiên từ tab khác phải bỏ dữ liệu riêng ở tab cũ. Dùng cùng một BroadcastChannel để nhận và phát trong tab. Khi đăng xuất chủ động, bỏ qua kết quả kiểm tra phiên đang chờ để tab hiện tại chỉ điều hướng một lần.

<!-- example: src/app/private-view.tsx -->
```tsx
'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

function clearDrafts(keepScope?: string) {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('product:') && (!keepScope || !key.startsWith('product:' + keepScope + ':'))) {
        sessionStorage.removeItem(key);
      }
    }
  } catch { /* browser policy disabled storage */ }
}

// Back/Forward can mount a cached route after popstate has fired, so the module remembers it.
let restored = false;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { restored = true; });

export function PrivateView({ scope, children }: { scope: string; children: ReactNode }) {
  const authChannel = useRef<BroadcastChannel | null>(null);
  const signingOut = useRef(false);
  const [exit, setExit] = useState<'changed' | 'logout'>();
  useEffect(() => {
    if (!exit) return;
    clearDrafts();
    if (exit === 'logout') window.location.replace('/access');
    else window.location.reload();
  }, [exit]);
  const [status, setStatus] = useState<'ready' | 'checking' | 'failed'>('ready');
  // Covered content may belong to the previous session. A form in use is never covered.
  const [covered, setCovered] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    clearDrafts(scope);
    let latest = 0;
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('auth-change') : null;
    authChannel.current = channel;
    async function verify(cover: boolean) {
      if (signingOut.current) return;
      const current = ++latest;
      if (cover) setCovered(true);
      setStatus('checking');
      try {
        const res = await fetch('/api/session', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
        if (!res.ok && res.status !== 401 && res.status !== 403) throw new Error();
        const next = res.ok ? (await res.json()).scope : null;
        if (current !== latest || signingOut.current) return;
        if (next !== scope) {
          setExit('changed');
        } else {
          restored = false;
          setCovered(false);
          setStatus('ready');
        }
      } catch { if (current === latest && !signingOut.current) setStatus('failed'); }
    }
    function recheck() { void verify(true); }
    function show(e: PageTransitionEvent) { if (e.persisted) recheck(); }
    function visibility() { if (document.visibilityState === 'visible') void verify(false); }
    window.addEventListener('pageshow', show);
    window.addEventListener('popstate', recheck);
    document.addEventListener('visibilitychange', visibility);
    channel?.addEventListener('message', recheck);
    void verify(restored);
    return () => {
      ++latest;
      window.removeEventListener('pageshow', show);
      window.removeEventListener('popstate', recheck);
      document.removeEventListener('visibilitychange', visibility);
      authChannel.current = null;
      channel?.close();
    };
  }, [scope, attempt]);

  async function logout() {
    if (document.querySelector('form[data-unsaved="true"]') &&
        !window.confirm('Bỏ bản nháp và đăng xuất?')) return;
    if (signingOut.current) return;
    signingOut.current = true;
    setStatus('checking');
    try {
      const res = await fetch('/api/session', { method: 'DELETE', headers: { 'X-Logout': '1' } });
      if (!res.ok) throw new Error();
      authChannel.current?.postMessage('logout');
      setExit('logout');
    } catch { signingOut.current = false; setStatus('failed'); }
  }

  if (exit) return <p role="status">Đang chuyển phiên…</p>;
  return <>
    <div hidden={covered}>
      {children}
      <button type="button" onClick={logout}>Đăng xuất</button>
    </div>
    {covered && status === 'checking' && <p role="status">Đang kiểm tra phiên…</p>}
    {status === 'failed' && <div>
      <p role="alert">Chưa kiểm tra được phiên.</p>
      <button type="button" onClick={() => setAttempt(n => n + 1)}>Kiểm tra lại phiên</button>
    </div>}
  </>;
}
```

## Dữ liệu công khai

Với catalog công khai giống nhau cho mọi người, có thể chủ động cache bằng `force-cache` và thời hạn `next.revalidate` phù hợp hoặc dùng tag để làm mới theo nhóm. Đặt thời hạn theo mức chấp nhận dữ liệu cũ. Không ghép `no-store` với thời gian revalidate dương trong cùng fetch. Nếu bật Cache Components, đối chiếu hướng dẫn theo đúng phiên bản và xem xét lại biên dữ liệu động.

## Làm mới sau ghi

[Action lưu](actions.md) gọi `revalidatePath` cho list, detail và trang sửa có liên quan, sau đó form chuyển hướng. Dữ liệu gốc của mẫu vẫn đọc mới ở upstream. `router.refresh()` yêu cầu lại cây server hiện tại nhưng không tự xóa Data Cache. Nếu nhiều URL chia sẻ dữ liệu gắn tag, xem xét `updateTag` trong Server Action khi cần đọc ngay giá trị mới hoặc `revalidateTag` với profile phù hợp khi chấp nhận kết quả cũ trong lúc cập nhật.

Kiểm tra production build, mở hai phiên có cùng ID nhưng tên khác nhau, sửa một phiên và đọc lại cả hai. Không suy chính sách cache từ HMR lúc chạy dev. Xem [fetch](https://nextjs.org/docs/app/api-reference/functions/fetch) và [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath).

## Nghiệm thu

- [ ] Cùng ID ở hai phiên không trả lẫn dữ liệu.
- [ ] Trở lại tab khi đang nhập vẫn giữ focus. API phiên lỗi rồi thử lại, bản nháp còn nguyên.
- [ ] Quay lại bằng history sau khi đổi tài khoản không hiện nội dung của phiên trước.
- [ ] Chọn cache riêng cho dữ liệu công khai và dữ liệu cá nhân.
- [ ] Đọc lại list và detail sau mutation cho đúng giá trị.
