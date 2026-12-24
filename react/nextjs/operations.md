# Tenant, tồn kho realtime và quan sát hệ thống

## Cách ly tenant

Mỗi tenant có thể dùng cùng ID cho sản phẩm khác. API tra tenant và người dùng từ phiên còn hiệu lực, kiểm quyền và ràng buộc tenant trong từng truy vấn. Khóa ghi chống trùng và yêu thích gắn thêm người dùng. Không dùng tenant do browser gửi để quyết định phạm vi đọc hay ghi. Server cấp mã scope công khai mới khi cấp lại phiên. Khi đổi tenant, áp dụng [vòng đời phiên](caching.md#vòng-đời-phiên) ở tất cả tab. Bản mẫu hỗ trợ nhiều tenant qua các phiên riêng. Host quản lý lựa chọn tenant và nhà cung cấp định danh.

## Kênh một chiều

Tra cứu một lần phù hợp với người đọc thỉnh thoảng. Với người theo dõi liên tục, bật Server-Sent Events khi có yêu cầu và đóng khi rời màn hình. Route Handler kiểm phiên và ID trước khi nối tới endpoint cố định. Đối chiếu scope để phát hiện màn hình cũ. Upstream có hợp đồng riêng chỉ phát snapshot số lượng công khai cho đúng tenant, kiểm lại phiên ở mỗi lần phát và heartbeat. Bảo đảm proxy không buffer luồng. Giới hạn số luồng, thời gian sống và chi phí heartbeat theo hạ tầng thực tế.

<!-- example: src/app/api/product/[id]/live/route.ts -->
```ts
import { ProductError } from '@/modules/mdm/features/product';
import { products } from '@/server/products';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { scope, events } = await products('read');
    if (new URL(request.url).searchParams.get('scope') !== scope) {
      return new Response(null, { status: 409, headers });
    }
    const { id } = await context.params;
    const upstream = await events(id, AbortSignal.any([request.signal, AbortSignal.timeout(60000)]));
    if (!upstream.ok || !upstream.body || upstream.headers.get('content-type') !== 'text/event-stream') {
      await upstream.body?.cancel();
      const status = [401, 403, 404].includes(upstream.status) ? upstream.status : 502;
      return new Response(null, { status, headers });
    }
    return new Response(upstream.body, {
      headers: { ...headers, 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' },
    });
  } catch (error) {
    const status = error instanceof ProductError && [401, 403, 404].includes(error.status)
      ? error.status : 502;
    return new Response(null, { status, headers });
  }
}
```

## Trạng thái kết nối

Mỗi lần kết nối nhận snapshot mới. Không cộng dồn delta khi nhận lại sự kiện. Phân biệt 0, đang chờ và mất kết nối. EventSource tự nối lại khi luồng bị ngắt. Server chủ động đóng luồng sau 60 giây nên chỉ báo mất kết nối khi quá 5 giây chưa nhận được snapshot mới. Với lỗi đóng hẳn, cho người dùng bật lại. Ứng dụng thật chỉ hiển thị một giá trị có hiệu lực tại một thời điểm.

<!-- example: src/app/mdm/product/live-stock.tsx -->
```tsx
'use client';
import { useEffect, useState, type ReactNode } from 'react';

export function LiveStock({ id, scope, children }: { id: string; scope: string; children: ReactNode }) {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!active) return;
    const stream = new EventSource('/api/product/' + id + '/live?scope=' + encodeURIComponent(scope));
    let lost: ReturnType<typeof setTimeout> | undefined;
    stream.onmessage = event => {
      clearTimeout(lost);
      lost = undefined;
      try {
        const { quantity } = JSON.parse(event.data);
        if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error();
        setMessage('Tồn kho trực tiếp: ' + quantity);
      } catch { setMessage('Dữ liệu không hợp lệ'); }
    };
    stream.onerror = () => {
      const report = () => setMessage('Mất kết nối tồn kho');
      if (stream.readyState === EventSource.CLOSED) { report(); setActive(false); }
      else lost ??= setTimeout(report, 5000);
    };
    return () => { clearTimeout(lost); stream.close(); };
  }, [active, id, scope]);

  return <>
    {!active && children}
    <section aria-label="Tồn kho trực tiếp">
    <button aria-pressed={active} onClick={() => {
      setMessage(active ? '' : 'Đang kết nối…');
      setActive(!active);
    }}>{active ? 'Dừng theo dõi' : 'Theo dõi tồn kho'}</button>
    <p aria-live="polite">{message}</p>
    </section>
  </>;
}
```

## Đối chiếu backend

[API HTTP với SQLite](../../validation/product-api/README.md) lưu phiên đã băm, phiên bản sản phẩm và kết quả tạo theo khóa. Bài kiểm tra dùng file thật, khởi động lại, thử hai cập nhật đồng thời, đổi tenant và xem log. Ghi request ID, route đã chuẩn hóa, phương thức, trạng thái và thời gian. Không ghi token, cookie, tiêu đề sản phẩm hoặc payload vào log. Theo dõi tỷ lệ 409/412, lỗi 5xx và độ trễ theo route. SQLite phân trang tại cơ sở dữ liệu, dùng ID để sắp xếp ổn định khi trùng tên. Đo chi phí lọc và offset sâu với dữ liệu thật. Mẫu chạy nhiều tiến trình cùng máy theo cách bên dưới. Với cụm nhiều máy, dùng kho phiên và cơ sở dữ liệu giao dịch dùng chung, đồng bộ sự kiện qua outbox và bus khi cần phát tới nhiều máy.

## Hai tiến trình và audit

Chạy `node --test validation/product-api/cluster.test.mjs` từ root trên Node 24. Bài thử tạo SQLite tạm với WAL, mở hai tiến trình API riêng trên loopback và cho hai đơn tranh cùng số tồn. Một giao dịch thành công, một nhận 409. Kiểm tra SSE ở tiến trình khác và thu hồi phiên. Sau restart, 12 client phát 120 lần đọc và thử lại lệnh. Ghi p50, p95 tham khảo theo môi trường. Điều kiện đạt là không giữ kho trùng, không âm kho và chỉ một sự kiện mỗi phiên bản.

- API mẫu giới hạn 100 luồng mỗi tiến trình và trả 429 khi đầy. Đọc lại phiên và số lượng mỗi 500 ms, chỉ phát giá trị thay đổi, heartbeat 10 giây và đóng sau 60 giây. Mất kết nối thì lấy snapshot mới. Không dùng snapshot làm lịch sử giao dịch.
- Trong Sales, ghi tenant, actor, ID đơn, phiên bản, thao tác, thời điểm và request ID vào sales_events trong cùng giao dịch. Đối chiếu X-Request-ID trên phản hồi với log kỹ thuật và sự kiện. Không lưu tệp hoặc nội dung đơn trong log. Giới hạn người đọc và đặt chính sách lưu trữ audit theo nghiệp vụ.
- Trước khi phát hành, đo p95, tỷ lệ lỗi và số kết nối trên tải đại diện. Theo dõi riêng 409 do hết tồn, 412 do xung đột, 429 do hết chỗ và 5xx. Nếu có ghi trùng hoặc sai tenant, dừng ghi, đối soát theo ID rồi mới cho phép thử lại. Kiểm tra khôi phục backup, rollback phiên bản ứng dụng và tính tương thích schema.
- Giới hạn thử nghiệm là nhiều tiến trình trên một máy. Không chia sẻ file WAL qua ổ đĩa mạng. Đối với Next.js nhiều máy, đồng bộ cache và invalidation của các vùng công khai, giữ dữ liệu riêng no-store. Chạy kiểm tra đổi phiên và webhook qua từng instance sau khi triển khai.

## Nghiệm thu

- [ ] Duyệt đồng thời và gửi lại lệnh sau restart không trừ lặp. Kiểm lại rollback khi thiếu dòng cuối.
- [ ] Đối chiếu request ID với audit, xác nhận không có nội dung đơn trong log.

- [ ] Cùng ID và cùng khóa tạo ở hai tenant không dùng chung bản ghi.
- [ ] Ngắt theo dõi khi rời màn hình. Luồng bên A không nhận tồn kho bên B.
- [ ] Kiểm tra lại ID yêu cầu trong log khi gặp lỗi và sau khi khởi động lại API.
