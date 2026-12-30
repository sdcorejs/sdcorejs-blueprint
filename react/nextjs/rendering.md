# SSR, Server Components và hydration

## Chọn vị trí render

Hai câu hỏi độc lập là component chạy ở đâu và dữ liệu sẵn sàng khi nào. Server Component có thể được dựng trước hoặc tính theo request. Với dữ liệu riêng, mẫu đọc cookie và gọi API `no-store` theo request. HTML lần đầu đã có dữ liệu Product sau khi stream hoàn tất. Không gọi vòng qua Route Handler của cùng ứng dụng từ Server Component khi có thể gọi service trực tiếp.

| Nhu cầu | Lựa chọn | Kiểm chứng |
| --- | --- | --- |
| Trang giới thiệu chung | Dựng trước nếu dữ liệu cho phép | Kiểm tra đầu ra build và chính sách cập nhật |
| List hoặc detail cá nhân hóa | Server Component đọc theo request | Tắt JavaScript và mở trực tiếp |
| Form tương tác | Client Component có HTML ban đầu | Nhập và submit sau hydration |
| Tồn kho khi bấm | Client fetch qua handler | Không request trước thao tác |

Chọn theo từng vùng. Nội dung công khai ổn định dùng SSG, thay đổi theo lượt xuất bản dùng ISR. Dữ liệu riêng quyết định quyền hoặc heading đi qua SSR trước khi gửi header. Chỉ stream vùng phụ bằng Suspense có fallback độc lập. Tra cứu theo thao tác dùng CSR. Các truy vấn độc lập có thể chạy song song sau khi xác thực, mỗi kết quả vẫn phải đúng phạm vi phiên. Đo TTFB, thời gian đến thao tác đầu và p95 theo route.

## Danh sách theo URL

Page đọc query, tạo request bằng model và gọi service. Cùng phản hồi trả quyền hiển thị và phạm vi phiên. Sau hydration, đối chiếu phiên riêng để phát hiện đổi tài khoản. Bảng có tiêu đề cột, tổng số dòng và chiều sort. Link giữ sort và tên cần tìm khi đổi trang. [Bộ lọc](interactions.md) giới hạn tên ở 80 ký tự và trả về trang đầu khi áp dụng. Đổi sort bỏ page cũ. HTML dùng danh sách liên kết thật nên vẫn đọc được khi tắt JavaScript. Không tải lại danh sách trong Effect sau hydration. Khi URL vượt phạm vi, chuyển về trang cuối hợp lệ và giữ sort.

Đặt liên kết Tạo sản phẩm bên phải dưới tiêu đề. Tìm kiếm, sắp xếp và phân trang là các điều khiển riêng.

<!-- example: src/app/mdm/product/page.tsx -->
```tsx
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ProductSearch } from './product-search';
import { productQuery, productFilter } from '@/modules/mdm/features/product';
import { productView } from '@/server/products';
import { PrivateView } from '@/app/private-view';
import { productPage } from '@/server/product-page';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function List({ searchParams }: Props) {
  const params = await searchParams;
  const query = productQuery(params);
  const term = productFilter(params.q);
  const suffix = term ? '&q=' + encodeURIComponent(term) : '';
  const { data: { items, total }, canWrite, scope } = await productPage(
    () => productView(service => service.list(query))
  );
  const page = (query.pageNumber ?? 0) + 1;
  const sort = query.orders?.[0].direction === 'DESC' ? 'desc' : 'asc';
  const href = (n: number) => '/mdm/product?page=' + n + '&sort=' + sort + suffix;

  const last = Math.max(1, Math.ceil(total / (query.pageSize ?? 2)));
  if (page > last) redirect(href(last));
  return (
    <PrivateView scope={scope}>
      <h1>Danh sách sản phẩm</h1>
      {canWrite && <div style={{ textAlign: 'right' }}><Link href="/mdm/product/create">Tạo sản phẩm</Link></div>}
      <ProductSearch key={scope + ':' + term} initial={term} sort={sort} scope={scope} />
      <p><Link href={'/mdm/product?sort=' + (sort === 'asc' ? 'desc' : 'asc') + suffix}>
        {sort === 'asc' ? 'Tên giảm dần' : 'Tên tăng dần'}
      </Link></p>
      {items.length === 0 && <p>Không có sản phẩm</p>}
      <table>
        <caption>{total} sản phẩm</caption>
        <thead><tr><th scope="col">ID</th>
          <th scope="col" aria-sort={sort === 'asc' ? 'ascending' : 'descending'}>Tên</th>
        </tr></thead>
        <tbody>{items.map(p => (
          <tr key={p.id}><td>{p.id}</td>
            <td><Link href={'/mdm/product/' + p.id}>{p.name}</Link></td>
          </tr>
        ))}</tbody>
      </table>
      <nav aria-label="Phân trang">
        {page > 1 && <Link href={href(page - 1)}>Trang trước</Link>}
        <span> Trang {page} </span>
        {page < last && <Link href={href(page + 1)}>Trang sau</Link>}
      </nav>
    </PrivateView>
  );
}
```

## Chi tiết theo ID

Khi truy cập trực tiếp, kiểm quyền trước khi đọc bản ghi. Chỉ render tên đã được ánh xạ từ DTO đúng ID. Truyền URL tương đối đã tạo từ ID hợp lệ và scope công khai xuống component tra cứu. Chỉ bật một trong hai cách tra cứu hoặc theo dõi [tồn kho trực tiếp](operations.md). Không đưa credential hay hàm transport vào props client.

Đặt Yêu thích trước Cập nhật trong cùng nhóm. Liên kết Cập nhật là hành động chính ngoài cùng bên phải. Giữ thao tác tồn kho và xác nhận xóa ở vùng riêng.

<!-- example: src/app/mdm/product/[id]/page.tsx -->
```tsx
import Link from 'next/link';
import { LiveStock } from '../live-stock';
import { Archive } from '../archive';
import { archiveProduct } from '../actions';
import { Favorite } from '../favorite';
import { setFavorite } from '../favorite-action';
import { StockCheck } from '@/modules/mdm/features/product/client';
import { productView } from '@/server/products';
import { PrivateView } from '@/app/private-view';
import { productPage } from '@/server/product-page';

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: product, canWrite, scope } = await productPage(
    () => productView(service => service.detail(id))
  );

  return (
    <PrivateView scope={scope}>
      <h1>{product.name}</h1>
      {canWrite && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
        <Favorite key={scope + ':' + id} initial={product.starred}
          save={setFavorite.bind(null, scope, id)} />
        <Link href={'/mdm/product/' + id + '/update'}>Cập nhật</Link>
      </div>}
      <LiveStock key={scope + ':' + id} id={id} scope={scope}>
        <StockCheck key={id} scope={scope} endpoint={'/api/product/' + id + '/stock'} />
      </LiveStock>
      {canWrite && product.archiveVersion && <Archive key={scope + ':' + id + ':' + product.archiveVersion}
        remove={archiveProduct.bind(null, scope, id, product.archiveVersion)} />}
    </PrivateView>
  );
}
```

Chỉ cho phép xác nhận xóa mềm khi backend báo canArchive, có phiên bản hợp lệ và người dùng có quyền ghi. Khóa thao tác đang gửi. Mở lại chi tiết khi có xung đột để đối chiếu.

<!-- example: src/app/mdm/product/archive.tsx -->
```tsx
'use client';
import { useActionState } from 'react';

export function Archive({ remove }: { remove: (previous: string, data: FormData) => Promise<string> }) {
  const [message, action, pending] = useActionState(remove, '');
  return <form action={action}>
    <label><input type="checkbox" name="confirm" value="yes" required /> Xác nhận xóa sản phẩm</label>
    <button type="submit" disabled={pending}>Xóa sản phẩm</button>
    {message && <p role="alert">{message}</p>}
  </form>;
}
```

## Hydration và điều hướng

Trong lần tải đầu, Next.js dùng kết quả Server Components cùng Client Components để tạo HTML. React nối event handler vào HTML của phần client khi JavaScript sẵn sàng. `'use client'` đánh dấu ranh giới import. Không đồng nhất Client Component với CSR thuần. Giá trị render đầu cần ổn định giữa server và browser. Tránh dùng thời gian hiện tại, số ngẫu nhiên hoặc localStorage trực tiếp khi render lần đầu.

Điều hướng qua Link có thể dùng RSC payload được prefetch. Server Component vẫn chạy phía server khi cần dữ liệu mới. Giữ các phần dùng hook và API browser ở entry tương tác. Props từ server phải tuần tự hóa được theo React. Server Action là tham chiếu đặc biệt, không cho phép truyền tùy ý một hàm server. Xem [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components).

## Nghiệm thu

- [ ] Tắt JavaScript vẫn đọc được dữ liệu chính của list và detail.
- [ ] Reload giữ page và sort, đổi sort về trang đầu.
- [ ] Sau hydration thao tác được, không có cảnh báo sai HTML.
