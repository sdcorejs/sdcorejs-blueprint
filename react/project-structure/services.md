# Service và model

## Hợp đồng danh sách

Mẫu dùng `PagingReq` và `PagingRes` từ dependency trực tiếp `@sdcorejs/utils/models`. Trang trong URL bắt đầu từ 1, `pageNumber` của API mẫu bắt đầu từ 0. Chỉ đổi chỉ số tại biên. Sắp xếp chỉ cho phép tên theo ASC hoặc DESC. Chuỗi lặp, âm, thập phân và số quá lớn quay về mặc định. Không truyền nguyên query chưa kiểm tra cho backend.

<!-- example: src/modules/mdm/features/product/services/product.model.ts -->
```ts
import type { PagingReq } from '@sdcorejs/utils/models';

export type ProductDto = Readonly<{ id: string; name: string }>;
export type SaveState = { error: string; savedId?: string; submitted?: string; intent?: string; conflict?: { id: string; name?: string }; invalidName?: boolean };
export type EditProduct = ProductDto & { readonly version: number };
export type WriteIntent = { id: null; key: string } | { id: string; version: number };
type Search = Record<string, string | string[] | undefined>;

export function productFilter(input: unknown) {
  return typeof input === 'string' ? input.trim().slice(0, 80).replace(/[\uD800-\uDBFF]$/, '') : '';
}

export function productQuery({ page, sort, q }: Search): PagingReq<ProductDto> {
  const n = typeof page === 'string' && /^[1-9]\d*$/.test(page) ? Number(page) : 0;
  const current = Number.isSafeInteger(n) && n > 0 && n <= Math.floor(Number.MAX_SAFE_INTEGER / 2) ? n : 1;
  const term = productFilter(q);
  const query: PagingReq<ProductDto> = {
    pageNumber: current - 1,
    pageSize: 2,
    orders: [{ field: 'name', direction: sort === 'desc' ? 'DESC' : 'ASC' }],
  };
  if (term) query.filters = [{ field: 'name', operator: 'CONTAIN', data: term }];
  return query;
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

Khi bảng yêu cầu `fields`, bổ sung `id` và `name` mà không sửa request gốc. Dùng DTO riêng cho dữ liệu rút gọn. Hỗ trợ chỉ số trang còn nhân được với cỡ trang trong khoảng số nguyên an toàn. Cỡ trang 2, ID số dương và giới hạn 80 đơn vị UTF-16 là lựa chọn của ví dụ. Khi cắt từ khóa, bỏ nửa đầu của cặp surrogate bị tách để URL vẫn mã hóa được. Khi ghép table của consumer, đối chiếu page đầu, chiều sort, filter nhóm, `fields` và kiểu response. Nếu UI gửi `asc/desc`, chuyển sang contract thật đúng một lần. Không giả định API của Core React giống Angular.

## Service theo entity

Khi backend công bố canArchive và version hợp lệ trong chi tiết, client có thể đề nghị xóa mềm qua DELETE với If-Match. Chỉ coi 204 là đã xóa. [NestJS Product](../../nestjs/product.md) hỗ trợ khả năng này. API SQLite hiện giữ nguyên hợp đồng cũ.

Feature nhận hàm gửi request từ host. Service giữ endpoint, kiểm tra status, ID trả về và hình dạng JSON. DTO chỉ chứa trường công khai được phép. Không ép kiểu toàn bộ payload thành DTO. Danh sách rỗng, lỗi quyền, lỗi mạng và response sai định dạng là các kết quả khác nhau.

<!-- example: src/modules/mdm/features/product/services/product.service.ts -->
```ts
import type { PagingReq, PagingRes } from '@sdcorejs/utils/models';
import { productId, productName, type ProductDto, type EditProduct, type WriteIntent } from './product.model';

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
    async count(req: PagingReq<ProductDto>, signal?: AbortSignal) {
      const raw = await read('/products/count', {
        method: 'POST', body: JSON.stringify(req), signal, headers: { 'Content-Type': 'application/json' },
      });
      if (!raw || typeof raw !== 'object' || !('total' in raw) || typeof raw.total !== 'number'
          || !Number.isSafeInteger(raw.total) || raw.total < 0) throw new ProductError(502);
      return raw.total;
    },
    async list(req: PagingReq<ProductDto>): Promise<PagingRes<ProductDto>> {
      const raw = await read('/products/search', {
        method: 'POST',
        body: JSON.stringify(req.fields
          ? { ...req, fields: [...new Set([...req.fields, 'id', 'name'])] } : req),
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
      const raw = await read('/products/' + id);
      const dto = product(raw, id);
      if (raw && typeof raw === 'object' && 'starred' in raw) {
        if (typeof raw.starred !== 'boolean') throw new ProductError(502);
        const archiveVersion = 'canArchive' in raw && raw.canArchive === true &&
          'version' in raw && typeof raw.version === 'number' && Number.isSafeInteger(raw.version) && raw.version > 0
          ? raw.version : undefined;
        return { ...dto, starred: raw.starred, archiveVersion };
      }
      return { ...dto, starred: false, archiveVersion: undefined };
    },
    async star(id: string, starred: boolean) {
      if (!productId(id) || typeof starred !== 'boolean') throw new ProductError(400);
      const raw = await read('/products/' + id + '/star', {
        method: 'PUT', body: JSON.stringify({ starred }),
        headers: { 'Content-Type': 'application/json' },
      });
      if (!raw || typeof raw !== 'object' || !('starred' in raw) || raw.starred !== starred) {
        throw new ProductError(502);
      }
      return raw.starred;
    },
    async edit(id: string): Promise<EditProduct> {
      if (!productId(id)) throw new ProductError(404);
      const raw = await read('/products/' + id);
      const dto = product(raw, id);
      if (!raw || typeof raw !== 'object' || !('version' in raw) || typeof raw.version !== 'number'
          || !Number.isSafeInteger(raw.version) || raw.version < 1) throw new ProductError(502);
      return { ...dto, version: raw.version };
    },
    async stock(id: string) {
      if (!productId(id)) throw new ProductError(404);
      const raw = await read('/products/' + id + '/stock');
      if (!raw || typeof raw !== 'object' || !('quantity' in raw)
          || typeof raw.quantity !== 'number' || !Number.isSafeInteger(raw.quantity)
          || raw.quantity < 0) throw new ProductError(502);
      return { quantity: raw.quantity };
    },
    async archive(id: string, version: number) {
      if (!productId(id) || !Number.isSafeInteger(version) || version < 1) throw new ProductError(400);
      const res = await send('/products/' + id, {
        method: 'DELETE', headers: { 'If-Match': '"' + version + '"' },
      });
      if (res.status !== 204) throw new ProductError(res.ok ? 502 : res.status);
    },
    async save(intent: WriteIntent, value: string) {
      const { id } = intent;
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (intent.id === null) {
        if (!/^[a-f0-9-]{36}$/i.test(intent.key)) throw new ProductError(400);
        headers.set('Idempotency-Key', intent.key);
      } else {
        if (!Number.isSafeInteger(intent.version) || intent.version < 1) throw new ProductError(400);
        headers.set('If-Match', '"' + intent.version + '"');
      }
      const name = productName(value);
      if (!name || (id !== null && !productId(id))) throw new ProductError(400);
      const raw = await read(id === null ? '/products' : '/products/' + id, {
        method: id === null ? 'POST' : 'PUT',
        body: JSON.stringify({ name }), headers,
      });
      return product(raw, id ?? undefined);
    },
  };
}
```

## Transport

Mẫu gửi POST search có JSON để giữ cấu trúc filter, thứ tự sort, `0` và `false`. Với API GET dùng serializer của consumer. Bản ghi để sửa cần phiên bản nguyên dương. PUT dùng `If-Match`, POST tạo dùng `Idempotency-Key`. Quyết định retry và timeout thuộc transport của host. Không tự retry mutation khi chưa có cơ chế chống ghi trùng. Không đặt state modal, loading hoặc lựa chọn dòng vào service.

## Nghiệm thu

- [ ] Trang 1 của URL gửi chỉ số 0 và giữ thứ tự khi đổi trang.
- [ ] Response có trường nội bộ được thu gọn trước khi render.
- [ ] ID sai không mở nhầm bản ghi và 403 không bị đổi thành danh sách rỗng.
