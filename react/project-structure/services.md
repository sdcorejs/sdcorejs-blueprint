# Service và model

## Hợp đồng danh sách

Mẫu dùng `PagingReq` và `PagingRes` từ dependency trực tiếp `@sdcorejs/utils/models`. Trang trong URL bắt đầu từ 1, `pageNumber` của API mẫu bắt đầu từ 0. Chỉ đổi chỉ số tại biên. Sắp xếp chỉ cho phép tên theo ASC hoặc DESC. Chuỗi lặp, âm, thập phân và số quá lớn quay về mặc định. Không truyền nguyên query chưa kiểm tra cho backend.

<!-- example: src/modules/mdm/features/product/services/product.model.ts -->
```ts
import type { PagingReq } from '@sdcorejs/utils/models';

export type ProductDto = Readonly<{ id: string; name: string }>;
export type SaveState = { error: string };
type Search = Record<string, string | string[] | undefined>;

export function productQuery({ page, sort }: Search): PagingReq<ProductDto> {
  const current = typeof page === 'string' && /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1;
  return {
    pageNumber: current - 1,
    pageSize: 2,
    orders: [{ field: 'name', direction: sort === 'desc' ? 'DESC' : 'ASC' }],
  };
}

export function productId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,8}$/.test(value);
}

export function productName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length > 0 && name.length <= 80 ? name : null;
}
```

Cỡ trang 2, ID số dương và giới hạn 80 ký tự là lựa chọn của ví dụ. Khi ghép table của consumer, đối chiếu page đầu, chiều sort, filter nhóm, `fields` và kiểu response. Nếu UI gửi `asc/desc`, chuyển sang contract thật đúng một lần. Không giả định API của Core React giống Angular.

## Service theo entity

Feature nhận hàm gửi request từ host. Service giữ endpoint, kiểm tra status, ID trả về và hình dạng JSON. DTO chỉ chứa trường công khai được phép. Không ép kiểu toàn bộ payload thành DTO. Danh sách rỗng, lỗi quyền, lỗi mạng và response sai định dạng là các kết quả khác nhau.

<!-- example: src/modules/mdm/features/product/services/product.service.ts -->
```ts
import type { PagingReq, PagingRes } from '@sdcorejs/utils/models';
import { productId, productName, type ProductDto } from './product.model';

type Send = (path: string, init?: RequestInit) => Promise<Response>;

export class ProductError extends Error {
  constructor(readonly status: number) {
    super('Product request failed');
  }
}

function product(raw: unknown, expected?: string): ProductDto {
  if (!raw || typeof raw !== 'object' || !('id' in raw) || !('name' in raw)
      || !productId(raw.id) || (expected !== undefined && expected !== raw.id)) {
    throw new ProductError(502);
  }
  const name = productName(raw.name);
  if (!name) throw new ProductError(502);
  return { id: raw.id, name };
}

export function createProductService(send: Send) {
  async function read(path: string, init?: RequestInit) {
    const response = await send(path, init);
    if (!response.ok) throw new ProductError(response.status);
    return response.json() as Promise<unknown>;
  }

  return {
    async list(req: PagingReq<ProductDto>): Promise<PagingRes<ProductDto>> {
      const raw = await read('/products/search', {
        method: 'POST',
        body: JSON.stringify(req),
        headers: { 'Content-Type': 'application/json' },
      });
      if (!raw || typeof raw !== 'object' || !('items' in raw) || !Array.isArray(raw.items)
          || !('total' in raw) || typeof raw.total !== 'number'
          || !Number.isSafeInteger(raw.total) || raw.total < raw.items.length) {
        throw new ProductError(502);
      }
      return { items: raw.items.map(value => product(value)), total: raw.total };
    },
    async detail(id: string) {
      if (!productId(id)) throw new ProductError(404);
      return product(await read('/products/' + id), id);
    },
    async stock(id: string) {
      if (!productId(id)) throw new ProductError(404);
      const raw = await read('/products/' + id + '/stock');
      if (!raw || typeof raw !== 'object' || !('quantity' in raw)
          || typeof raw.quantity !== 'number' || !Number.isSafeInteger(raw.quantity)
          || raw.quantity < 0) throw new ProductError(502);
      return { quantity: raw.quantity };
    },
    async save(id: string | null, value: string) {
      const name = productName(value);
      if (!name || (id !== null && !productId(id))) throw new ProductError(400);
      const raw = await read(id === null ? '/products' : '/products/' + id, {
        method: id === null ? 'POST' : 'PUT',
        body: JSON.stringify({ name }),
        headers: { 'Content-Type': 'application/json' },
      });
      return product(raw, id ?? undefined);
    },
  };
}
```

## Transport

Mẫu gửi POST search có JSON để giữ cấu trúc filter, thứ tự sort, `0` và `false`. Với API GET dùng serializer của consumer. Quyết định retry và timeout thuộc transport của host. Không tự retry mutation khi chưa có cơ chế chống ghi trùng. Không đặt state modal, loading hoặc lựa chọn dòng vào service.

## Nghiệm thu

- [ ] Trang 1 của URL gửi chỉ số 0 và giữ thứ tự khi đổi trang.
- [ ] Response có trường nội bộ được thu gọn trước khi render.
- [ ] ID sai không mở nhầm bản ghi và 403 không bị đổi thành danh sách rỗng.
