# Product dùng chung cho Angular và Next.js

## Hai cách gọi một hợp đồng

[Angular](../angular/project-structure/services.md) chuyển `GET /api/alpha/products` hoặc mount beta qua gateway thành `GET /products`, dùng scalar và mảng JSON trong query. [Next.js](../react/nextjs/authentication.md) gửi trạng thái lọc trong body của `POST /products/search`, dùng `/products/count` để xem trước. Cả hai tính trang từ 0, trả ID dạng chuỗi, chỉ sắp xếp và lọc theo danh sách cột công khai. Mẫu hỗ trợ CONTAIN và một cấp nhóm OR hoặc AND. Giới hạn 100 dòng mỗi trang. Bổ sung operator mới bằng schema và kiểm thử cả hai đường đọc.

| Phương thức và đường dẫn | Ý nghĩa |
| --- | --- |
| GET /products, POST /products/search | Danh sách items và total |
| POST /products/count | Chỉ trả total |
| GET /products/:id | Chi tiết, version, starred và khả năng xóa |
| POST /products | Tạo với Idempotency-Key UUID, trả 201 hoặc 200 khi gửi lại |
| PUT /products/:id | Đổi tên hoặc trạng thái với If-Match, giữ nguyên mã |
| DELETE /products/:id | Xóa mềm với If-Match, trả 204 khi thành công |
| PUT /products/:id/star | Đặt trạng thái yêu thích của người đang đăng nhập |
| GET /products/:id/stock, GET /products/:id/events | Tồn hiện tại và cập nhật qua SSE |

## Chuẩn hóa đầu vào

Mọi lệnh ghi cần X-View-Scope đã nhận khi đọc quyền. Scope là dấu nhận biết phiên cũ. Bearer do host chuyển từ cookie đã kiểm tra tại biên. Quyền của phiên do backend quyết định. DTO ghi từ Next.js chỉ có name. Khi tạo, server cấp mã và trạng thái active. Khi sửa, bỏ qua trường vắng mặt. DTO Angular gửi cả code và status. Không nhận giá hay số tồn từ hai form này.

<!-- example: src/modules/mdm/features/product/product.dto.ts -->
```ts
import { BadRequestException, HttpException } from '@nestjs/common';
import { z } from 'zod';

const text = z.string().refine(s => s.isWellFormed() && !s.includes('\0'));
const field = z.enum(['code', 'name', 'status']);
const term = z.strictObject({ field, operator: z.literal('CONTAIN'), data: text.pipe(z.string().max(80)) });
const group = z.strictObject({ operator: z.enum(['AND', 'OR']), data: z.array(term).min(1).max(4) });
const search = z.strictObject({
  pageNumber: z.int().nonnegative().default(0), pageSize: z.int().min(1).max(100).default(20),
  orders: z.array(z.strictObject({ field, direction: z.enum(['ASC', 'DESC']) })).max(3).default([]),
  filters: z.array(z.union([term, group])).max(8).default([]),
  fields: z.array(z.union([field, z.literal('id')])).max(4).optional(),
}).refine(v => Number.isSafeInteger(v.pageNumber * v.pageSize));
export type ProductSearch = z.infer<typeof search>;
export const write = z.strictObject({
  name: text.pipe(z.string().trim().min(1).max(80)),
  code: text.pipe(z.string().trim().min(1).max(64)).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});
export type ProductInput = z.infer<typeof write>;
export const favorite = z.strictObject({ starred: z.boolean() });
export const identifier = z.string().regex(/^[1-9]\d{0,8}$/).transform(Number);
export const intent = z.uuid().transform(s => s.toLowerCase());

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}

export function paging(value: unknown, query = false) {
  if (!query) return parse(search, value);
  const raw = parse(z.record(z.string(), z.string()), value);
  const normalized: Record<string, unknown> = {};
  for (const [key, input] of Object.entries(raw)) {
    if (key === 'pageNumber' || key === 'pageSize') {
      if (!/^\d+$/.test(input)) throw new BadRequestException();
      normalized[key] = Number(input);
    } else {
      if (!['fields', 'filters', 'orders'].includes(key)) throw new BadRequestException();
      try { normalized[key] = JSON.parse(input); } catch { throw new BadRequestException(); }
    }
  }
  return parse(search, normalized);
}

export function match(header?: string) {
  if (!header) throw new HttpException('IF_MATCH_REQUIRED', 428);
  const version = /^"([1-9]\d{0,9})"$/.exec(header)?.[1];
  if (!version || Number(version) > 2147483647) throw new BadRequestException();
  return Number(version);
}
```

## Tạo, sửa và xóa

Khóa tạo có phạm vi tenant, actor và UUID. Bản ghi chống lặp lưu cùng giao dịch với sản phẩm. Lặp cùng dữ liệu trả lại kết quả lần đầu kể cả khi tên đã được cập nhật sau đó. Không tái tạo sản phẩm khi client gửi lại sau khi đã xóa. Quy định thời gian giữ khóa và phản hồi theo chính sách dữ liệu của dự án.

Ghi thiếu phiên bản nhận 428. Khi nhận 412, giữ bản nháp và mở lại để đối chiếu. 409 báo xung đột mã, khóa tạo, phiên cũ hoặc còn hàng. Khóa theo tenant và ID trước khi cập nhật. Kiểm tra lại phiên sau khi chờ khóa. Đánh dấu yêu thích lưu theo actor và độc lập với version của sản phẩm.

Khi tạo, 409 trả một trong ba `code` đã công bố. Lần gửi bị từ chối không ghi gì.

| `code` | Nguyên nhân | Cách phục hồi |
| --- | --- | --- |
| `INTENT` | Lần gửi trước với cùng khóa đã tạo sản phẩm, nội dung lần này khác | Kiểm tra danh sách trước khi tạo mới |
| `CODE` | Mã đã được dùng trong tenant, hoặc bắt đầu bằng `AUTO-` dành cho mã tự cấp | Nhập mã khác rồi gửi lại, dùng tiếp khóa cũ |
| `STALE_VIEW` | Phiên đã đổi sau khi mở form | Sao chép nội dung cần giữ rồi tải lại trang. Gửi lại vẫn bị từ chối |

So trùng mã không phân biệt hoa thường và tính cả sản phẩm đã xóa mềm. Vì vậy mã có thể bị trùng dù không thấy trong danh sách. Cách client đọc `code` nằm ở [mã lỗi và cách phục hồi](http.md#mã-lỗi-và-cách-phục-hồi). Form chỉ gửi tên, như mẫu Next.js, không gặp `CODE` nên có thể dùng một câu chung.

Khi sửa, 409 báo phiên đã đổi hoặc `code` gửi lên khác mã đã lưu. Cả hai có cùng cách phục hồi là sao chép nội dung cần giữ rồi tải lại trang, nên thao tác sửa không công bố `code`. API kiểm phiên trước rồi mới so phiên bản. Phiên đã đổi thì trả 409, kể cả khi phiên bản cũng đã cũ. Phiên còn đúng mà phiên bản đã cũ thì trả 412.

Phiên có thể đổi giữa PUT trả 412 và GET chi tiết dùng để đối chiếu. Nếu GET trả 409, kể cả sau khi người dùng bấm thử lại, giữ nháp và dừng đọc với phạm vi phiên cũ. Mời sao chép nội dung rồi tải lại trang. Không tự lấy phạm vi phiên khác, đổi phiên bản hay gửi lại PUT. Nếu GET lỗi mạng hoặc 5xx, cho thử lại riêng GET. Khi đọc được bản mới, chỉ dùng phiên bản đó sau khi người sửa chọn chấp nhận.

`runInTransaction` mở giao dịch một lần. Truyền runner đang hoạt động của cùng DataSource làm tham số thứ ba để tham gia giao dịch sẵn có. Chỉ bên mở giao dịch được commit, rollback và release. Truyền lỗi ghi hoặc audit về bên mở. Không tự động thử lại khi chưa biết kết quả commit.

Khi cần isolation cụ thể, có thể dùng `DataSource.transaction('REPEATABLE READ', ...)` và truyền runner của manager cho Core sau khi xác nhận có runner. Với PostgreSQL, nếu dùng `runInTransaction` để mở giao dịch, đặt `SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY` trước truy vấn đầu tiên cho trang chỉ đọc cần cùng snapshot. Giữ nguyên mức isolation và thứ tự khóa của từng nghiệp vụ khi chuyển đổi.

Nếu trả lại biên nhận cũ, bỏ qua lệnh tạo và audit. Với cập nhật, dùng khóa để đối chiếu phiên và If-Match, sau đó `updateVersioned` sử dụng phiên bản đã kiểm tra ngay trong điều kiện ghi. Với xóa, giữ khóa đến khi kiểm tra tồn và gọi `softDelete`. Để TypeORM tăng `@VersionColumn` đúng một lần.

<!-- example: src/modules/mdm/features/product/product.service.ts -->
```ts
import { createHash } from 'node:crypto';
import {
  ConflictException, ForbiddenException, Injectable, PreconditionFailedException,
} from '@nestjs/common';
import { runInTransaction } from '@sdcorejs/nestjs/core';
import { DataSource, QueryFailedError, type QueryRunner } from 'typeorm';
import { Identity, type Actor } from '../../../identity';
import { Stock } from '../../../inventory';
import type { ProductInput, ProductSearch } from './product.dto';
import type { Product } from './product.entity';
import { actions, detail } from './product.mapper';
import { ProductRepository } from './product.repository';

@Injectable()
export class ProductService {
  constructor(
    private readonly db: DataSource, private readonly identity: Identity,
    private readonly repo: ProductRepository, private readonly stock: Stock,
  ) {}

  private viewer() {
    const actor = this.identity.current();
    if (!actor.read) throw new ForbiddenException();
    return actor;
  }

  private writer(scope?: string) {
    const actor = this.viewer();
    if (!actor.write) throw new ForbiddenException();
    if (actor.scope !== scope) throw new ConflictException('STALE_VIEW');
    return actor;
  }

  list(query: ProductSearch, countOnly = false) {
    const { tenant } = this.viewer();
    return this.db.transaction('REPEATABLE READ', tx => this.repo.list(tx, tenant, query, countOnly));
  }

  async read(id: number) {
    const { actor, tenant, write } = this.viewer();
    const row = await this.repo.get(this.db.manager, tenant, id);
    const [starred, stock] = await Promise.all([
      this.repo.starred(this.db.manager, tenant, actor, id),
      write ? this.stock.read(this.db.manager, tenant, [String(id)]) : undefined,
    ]);
    return { ...detail(row), starred, ...actions(write, stock?.[id]) };
  }

  async quantity(id: number, checkSession = false) {
    const user = this.viewer();
    return this.db.transaction(async tx => {
      if (checkSession) await this.identity.lockSession(tx, user);
      await this.repo.get(tx, user.tenant, id);
      const stock = await this.stock.read(tx, user.tenant, [String(id)]);
      return { quantity: stock[id] };
    });
  }

  async create(scope: string | undefined, key: string, data: ProductInput) {
    const user = this.writer(scope);
    const keys: [string, string, string] = [user.tenant, user.actor, key];
    const digest = createHash('sha256').update(JSON.stringify(data)).digest('hex');
    try {
      return await runInTransaction(this.db, async runner => {
        const tx = runner.manager;
        await this.repo.lockIntent(tx, keys);
        await this.identity.lockSession(tx, user);
        const old = await this.repo.receipt(tx, keys);
        if (old) {
          if (old.digest !== digest) throw new ConflictException('INTENT');
          return { status: 200, data: old.response };
        }
        if (data.code?.toUpperCase().startsWith('AUTO-')) throw new ConflictException('CODE');
        const saved = detail(await this.repo.create(runner, data));
        await this.repo.remember(tx, keys, { digest, response: saved });
        return { status: 201, data: saved };
      });
    } catch (e) {
      if (e instanceof QueryFailedError && e.driverError.constraint === 'product_code') {
        throw new ConflictException('CODE');
      }
      throw e;
    }
  }

  private change<T>(scope: string | undefined, id: number, version: number | null,
    save: (runner: QueryRunner, row: Product, user: Actor) => Promise<T>) {
    const user = this.writer(scope);
    return runInTransaction(this.db, async runner => {
      const tx = runner.manager;
      const row = await this.repo.get(tx, user.tenant, id, true);
      await this.identity.lockSession(tx, user);
      if (version !== null && row.version !== version) throw new PreconditionFailedException();
      return save(runner, row, user);
    });
  }

  update(scope: string | undefined, id: number, version: number, data: ProductInput) {
    return this.change(scope, id, version, async (runner, row) => {
      if (data.code !== undefined && row.code !== data.code) throw new ConflictException('CODE');
      return detail(await this.repo.update(runner, row, data));
    });
  }

  archive(scope: string | undefined, id: number, version: number) {
    return this.change(scope, id, version, async (runner, row) => {
      if (await this.stock.hasAvailable(runner.manager, row.tenant, id)) throw new ConflictException('IN_STOCK');
      await this.repo.archive(runner, id);
    });
  }

  star(scope: string | undefined, id: number, starred: boolean) {
    return this.change(scope, id, null, (runner, row, user) =>
      this.repo.star(runner.manager, row.tenant, user.actor, id, starred));
  }
}
```

## Endpoint và phân quyền

`VerifiedPermissionGuard` yêu cầu các mã LIST cho danh sách, tìm kiếm và đếm, DETAIL cho chi tiết, tồn và SSE, CREATE cho tạo, UPDATE cho sửa và đánh dấu, DELETE cho xóa mềm. Service vẫn kiểm quyền trên bản ghi và điều kiện nghiệp vụ khi ghi.

Dùng `can` + động từ cho quyền thao tác, chẳng hạn `canUpdate`, `canArchive`, `canStar`. `GET /products/:id` trả các cờ từ mapper đã định kiểu `ActionFlags`. `starred` mô tả trạng thái hiện có. Tên trạng thái mới nên dùng `is` hoặc `has`. Biên nhận và danh sách giữ nguyên cấu trúc. `canArchive` chỉ bật khi người dùng có quyền ghi và tồn khả dụng bằng 0. Cờ giúp UI chọn thao tác. Khi xóa, service kiểm tra lại tồn sau khi khóa vì số lượng có thể thay đổi từ lúc mở trang. DTO nghiêm ngặt từ chối cờ quyền do client gửi.

Dùng response header khi SSR yêu cầu X-Include-View. Angular giữ scope gắn với lần tải quyền. Khi phát hiện thay đổi phiên, hủy UI cũ trước khi nạp lại. Trình duyệt gọi qua host cùng origin. Gateway kiểm tra origin và CSRF, chỉ chuyển tiếp những route và header cần dùng.

SSE gửi ảnh chụp tồn kho mới khi thay đổi, giới hạn 60 giây mỗi kết nối, kiểm lại phiên khi đọc. Đây là ví dụ polling có giới hạn mỗi tiến trình. Nếu cần phục vụ nhiều kết nối, đo tải pool, dùng kênh phân phối riêng và phân quyền từng lần đăng ký.

<!-- example: src/modules/mdm/features/product/product.controller.ts -->
```ts
import {
  Body, Controller, Delete, Get, Headers, HttpCode, HttpException, Param,
  Post, Put, Query, Res, UseGuards,
} from '@nestjs/common';
import { HasPermission, VerifiedPermissionGuard } from '@sdcorejs/nestjs/auth';
import type { Response } from 'express';
import { setTimeout as pause } from 'node:timers/promises';
import { favorite, identifier, intent, match, paging, parse, write } from './product.dto';
import { ProductService } from './product.service';

@Controller('products')
@UseGuards(VerifiedPermissionGuard)
export class ProductController {
  constructor(private readonly service: ProductService) {}
  private streams = 0;

  @HasPermission('MDM_PRODUCT_A_LIST')
  @Get()
  list(@Query() request: unknown) { return this.service.list(paging(request, true)); }

  @HasPermission('MDM_PRODUCT_A_LIST')
  @Post('search') @HttpCode(200)
  search(@Body() request: unknown) { return this.service.list(paging(request)); }

  @HasPermission('MDM_PRODUCT_A_LIST')
  @Post('count') @HttpCode(200)
  count(@Body() request: unknown) { return this.service.list(paging(request), true); }

  @HasPermission('MDM_PRODUCT_A_DETAIL')
  @Get(':id')
  read(@Param('id') id: string) { return this.service.read(parse(identifier, id)); }

  @HasPermission('MDM_PRODUCT_A_CREATE')
  @Post()
  async create(@Headers('x-view-scope') scope: string | undefined, @Headers('idempotency-key') key: string,
    @Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const result = await this.service.create(scope, parse(intent, key), parse(write, body));
    res.status(result.status);
    return result.data;
  }

  @HasPermission('MDM_PRODUCT_A_UPDATE')
  @Put(':id')
  update(@Headers('x-view-scope') scope: string, @Param('id') id: string,
    @Headers('if-match') version: string, @Body() body: unknown) {
    return this.service.update(scope, parse(identifier, id), match(version), parse(write, body));
  }

  @HasPermission('MDM_PRODUCT_A_DELETE')
  @Delete(':id') @HttpCode(204)
  archive(@Headers('x-view-scope') scope: string, @Param('id') id: string, @Headers('if-match') version: string) {
    return this.service.archive(scope, parse(identifier, id), match(version));
  }

  @HasPermission('MDM_PRODUCT_A_UPDATE')
  @Put(':id/star')
  star(@Headers('x-view-scope') scope: string, @Param('id') id: string, @Body() body: unknown) {
    return this.service.star(scope, parse(identifier, id), parse(favorite, body).starred);
  }

  @HasPermission('MDM_PRODUCT_A_DETAIL')
  @Get(':id/stock')
  stock(@Param('id') id: string) { return this.service.quantity(parse(identifier, id)); }

  @HasPermission('MDM_PRODUCT_A_DETAIL')
  @Get(':id/events')
  async events(@Param('id') raw: string, @Res() res: Response) {
    const id = parse(identifier, raw);
    if (this.streams >= 100) throw new HttpException('LIMIT', 429);
    this.streams++;
    try {
      let last: number | undefined;
      const expires = Date.now() + 60_000;
      while (!res.destroyed && Date.now() < expires) {
        const { quantity } = await this.service.quantity(id, true);
        if (res.destroyed) return;
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' });
        if (last !== quantity && !res.writableNeedDrain) {
          res.write('data: ' + JSON.stringify({ quantity }) + '\n\n');
          last = quantity;
        }
        await pause(500);
      }
      res.end();
    } finally { this.streams--; }
  }
}
```

## Đăng ký trong module

ProductModule đăng ký entity và provider nội bộ. MdmModule chỉ export Directory để Sales đọc bảng giá. Không inject ProductRepository từ Sales. Phần kho cung cấp thao tác có tên nghiệp vụ qua entry của Inventory.

<!-- example: src/modules/mdm/features/product/product.module.ts -->
```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IdentityModule } from '../../../identity';
import { InventoryModule } from '../../../inventory';
import { Product } from './product.entity';
import { ProductController } from './product.controller';
import { ProductRepository } from './product.repository';
import { ProductService } from './product.service';

@Module({
  imports: [IdentityModule, InventoryModule, TypeOrmModule.forFeature([Product])],
  providers: [ProductRepository, ProductService], controllers: [ProductController],
})
export class ProductModule {}
```

<!-- example: src/modules/mdm/mdm.module.ts -->
```ts
import { Module } from '@nestjs/common';
import { Directory } from './features/directory/directory.service';
import { ProductModule } from './features/product/product.module';

@Module({ imports: [ProductModule], providers: [Directory], exports: [Directory] })
export class MdmModule {}
```

## Nghiệm thu

- [ ] Cùng bản ghi mở được từ hai giao diện, giữ mã và trạng thái khi chỉ cập nhật tên.
- [ ] Retry lệnh tạo, xung đột khi cập nhật và khi xóa, scope cũ và quyền chỉ đọc được kiểm qua HTTP.
- [ ] Sau PUT 412, thử đổi phiên trước GET đầu và trước lần thử lại sau 503. Cả hai GET trả 409, giao diện hướng dẫn tải lại trang và PostgreSQL giữ nguyên dữ liệu cùng phiên bản của người sửa khác.
- [ ] Tạo bị từ chối vì khóa tạo, mã hoặc phiên cũ trả đúng `code` và không ghi gì.
- [ ] Danh sách và tổng số cùng bộ lọc, phân biệt tenant và không hiển thị bản ghi đã xóa.
