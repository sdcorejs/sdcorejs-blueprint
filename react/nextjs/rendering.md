# SSR, Server Components và hydration

## Chọn vị trí render

Hai câu hỏi độc lập là component chạy ở đâu và dữ liệu sẵn sàng khi nào. Server Component có thể được dựng trước hoặc tính theo request. Với dữ liệu riêng, mẫu đọc cookie và gọi API `no-store` theo request. HTML lần đầu đã có dữ liệu Product sau khi stream hoàn tất. Không gọi vòng qua Route Handler của cùng ứng dụng từ Server Component khi có thể gọi service trực tiếp.

| Nhu cầu | Lựa chọn | Kiểm chứng |
| --- | --- | --- |
| Trang giới thiệu chung | Dựng trước nếu dữ liệu cho phép | Kiểm tra đầu ra build và chính sách cập nhật |
| List hoặc detail cá nhân hóa | Server Component đọc theo request | Tắt JavaScript và mở trực tiếp |
| Form tương tác | Client Component có HTML ban đầu | Nhập và submit sau hydration |
| Tồn kho khi bấm | Client fetch qua handler | Không request trước thao tác |

## Danh sách theo URL

Page đọc query, tạo request bằng model và gọi service. Link giữ sort khi đổi trang. Đổi sort bỏ page cũ. HTML dùng danh sách liên kết thật nên vẫn đọc được khi tắt JavaScript. Không tải lại danh sách trong Effect sau hydration. Với danh sách rỗng vẫn giữ link quay về khi người dùng nhập trang vượt phạm vi.

<!-- example: src/app/mdm/product/page.tsx -->
```tsx
import Link from 'next/link';
import { productQuery } from '@/modules/mdm/features/product';
import { products } from '@/server/products';
import { productPage } from '@/server/product-page';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function List({ searchParams }: Props) {
  const query = productQuery(await searchParams);
  const { items, total, canWrite } = await productPage(async () => {
    const { service, canWrite } = await products('read');
    return { ...await service.list(query), canWrite };
  });
  const page = (query.pageNumber ?? 0) + 1;
  const sort = query.orders?.[0].direction === 'DESC' ? 'desc' : 'asc';
  const href = (n: number) => '/mdm/product?page=' + n + '&sort=' + sort;

  return (
    <>
      <h1>Danh sách sản phẩm</h1>
      {canWrite && <Link href="/mdm/product/create">Tạo sản phẩm</Link>}
      <p><Link href={'/mdm/product?sort=' + (sort === 'asc' ? 'desc' : 'asc')}>
        {sort === 'asc' ? 'Tên giảm dần' : 'Tên tăng dần'}
      </Link></p>
      {items.length === 0 && <p>Không có sản phẩm</p>}
      <ul>{items.map(p => (
        <li key={p.id}><Link href={'/mdm/product/' + p.id}>{p.name}</Link></li>
      ))}</ul>
      <nav aria-label="Phân trang">
        {page > 1 && <Link href={href(page - 1)}>Trang trước</Link>}
        <span> Trang {page} </span>
        {page * (query.pageSize ?? 2) < total && <Link href={href(page + 1)}>Trang sau</Link>}
      </nav>
    </>
  );
}
```

## Chi tiết theo ID

Khi truy cập trực tiếp, kiểm quyền trước khi đọc bản ghi. Chỉ render tên đã được ánh xạ từ DTO đúng ID. Truyền URL tương đối đã tạo từ ID hợp lệ xuống component tra cứu. Không đưa credential hay hàm transport vào props client.

<!-- example: src/app/mdm/product/[id]/page.tsx -->
```tsx
import Link from 'next/link';
import { StockCheck } from '@/modules/mdm/features/product/client';
import { products } from '@/server/products';
import { productPage } from '@/server/product-page';

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { product, canWrite } = await productPage(async () => {
    const { service, canWrite } = await products('read');
    return { product: await service.detail(id), canWrite };
  });

  return (
    <>
      <h1>{product.name}</h1>
      {canWrite && <Link href={'/mdm/product/' + id + '/update'}>Cập nhật</Link>}
      <StockCheck key={id} endpoint={'/api/product/' + id + '/stock'} />
    </>
  );
}
```

## Hydration và điều hướng

Trong lần tải đầu, Next.js dùng kết quả Server Components cùng Client Components để tạo HTML. React nối event handler vào HTML của phần client khi JavaScript sẵn sàng. `'use client'` đánh dấu ranh giới import. Không đồng nhất Client Component với CSR thuần. Giá trị render đầu cần ổn định giữa server và browser. Tránh dùng thời gian hiện tại, số ngẫu nhiên hoặc localStorage trực tiếp khi render lần đầu.

Điều hướng qua Link có thể dùng RSC payload được prefetch. Server Component vẫn chạy phía server khi cần dữ liệu mới. Giữ các phần dùng hook và API browser ở entry tương tác. Props từ server phải tuần tự hóa được theo React. Server Action là tham chiếu đặc biệt, không cho phép truyền tùy ý một hàm server. Xem [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components).

## Nghiệm thu

- [ ] Tắt JavaScript vẫn đọc được dữ liệu chính của list và detail.
- [ ] Reload giữ page và sort, đổi sort về trang đầu.
- [ ] Sau hydration thao tác được, không có cảnh báo sai HTML.
