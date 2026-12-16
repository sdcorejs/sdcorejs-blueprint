# Dữ liệu Product và migration

## Chuyển đổi dữ liệu đang có

Mở rộng bảng `mdm_products` đang dùng cho Sales. Migration mới tạo mã cho bản ghi cũ, giữ nguyên giá và khóa ngoại theo tenant. Mã tự cấp dùng tiền tố AUTO-, dành riêng cho server. Tên, mã, trạng thái và phiên bản do MDM quản lý. Giá NULL nghĩa là chưa niêm yết. Sản phẩm chưa có giá, ngừng hoạt động hoặc đã xóa sẽ không được thêm vào đơn mới. Bản chụp giá trong đơn đã duyệt vẫn giữ nguyên.

Chạy migration trước khi nhận ghi. Với bảng lớn, thêm cột nullable trước, backfill theo lô và siết constraint ở lần triển khai kế tiếp. Mẫu dưới dành cho DB nhỏ trong cửa sổ bảo trì. Hai cờ quyền mặc định false, host cấp lại khi tạo phiên mới. Cấu hình role nullable cho phiên chỉ dùng Product. Với rolling deploy cần nâng guard cũ trước khi cho phép role null.

<!-- example: src/database/migrations/product.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Product1780000001000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      ALTER TABLE app_sessions
        ALTER COLUMN role DROP NOT NULL,
        ADD COLUMN product_read boolean NOT NULL DEFAULT false,
        ADD COLUMN product_write boolean NOT NULL DEFAULT false,
        ADD CONSTRAINT write_needs_read CHECK (NOT product_write OR product_read);
      ALTER TABLE mdm_products
        ALTER COLUMN price DROP NOT NULL,
        ADD COLUMN code varchar(64),
        ADD COLUMN status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
        ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version>0),
        ADD COLUMN archived_at timestamptz;
      UPDATE mdm_products SET code='AUTO-' || id;
      ALTER TABLE mdm_products ALTER COLUMN code SET NOT NULL;
      CREATE UNIQUE INDEX product_code ON mdm_products(tenant, lower(code));
      CREATE SEQUENCE product_ids MAXVALUE 999999999;
      SELECT setval('product_ids', COALESCE(MAX(id),1), MAX(id) IS NOT NULL) FROM mdm_products;
      CREATE TABLE product_creates (
        tenant text, actor text, intent uuid, digest text NOT NULL, response jsonb NOT NULL,
        PRIMARY KEY(tenant,actor,intent)
      );
      CREATE TABLE product_stars (
        tenant text, actor text, product_id integer, PRIMARY KEY(tenant,actor,product_id),
        FOREIGN KEY (tenant,product_id) REFERENCES mdm_products(tenant,id)
      );
    `);
  }

  async down() {
    throw new Error('Restore the verified backup before switching back.');
  }
}
```

## Cấu hình TypeORM

Một DataSource cho cùng giao dịch. Đăng ký entity bằng `forFeature` trong module sở hữu và bật `autoLoadEntities`. Không bật synchronize trên dữ liệu nghiệp vụ. CLI chạy migration cần danh sách tường minh vì không khởi động Nest. Chỉ dùng tài khoản có quyền DDL trong job triển khai. Cấu hình riêng quyền truy cập bảng và sequence cho tài khoản chạy API.

<!-- example: src/database/database.module.ts -->
```ts
import { Module, type DynamicModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InitialSales1780000000000 } from './migrations/initial';
import { Product1780000001000 } from './migrations/product';
import { Outbox1780000002000 } from './migrations/outbox';

export const migrations = [InitialSales1780000000000, Product1780000001000, Outbox1780000002000];

@Module({})
export class DatabaseModule {
  static register(url: string): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [TypeOrmModule.forRoot({
        type: 'postgres', url, autoLoadEntities: true, synchronize: false,
        migrations, retryAttempts: 1,
        extra: { connectionTimeoutMillis: 3000, statement_timeout: 5000, lock_timeout: 3000 },
      })],
    };
  }
}
```

## Entity và mapper

Entity ánh xạ kiểu lưu trữ. Mapper chọn trường công khai theo từng mục đích, chuyển ID số thành chuỗi cho cả hai UI. Tránh lan truyền entity qua HTTP khi thêm cột nội bộ. Dùng ContextService của Core để lấy actor đã xác minh ở Identity. `@Scoped` chỉ bảo vệ đường truy vấn có strategy phù hợp, nên mọi câu SQL và TypeORM trong repository này đều ràng buộc tenant tường minh.

<!-- example: src/modules/mdm/features/product/product.entity.ts -->
```ts
import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('mdm_products')
export class Product {
  @PrimaryColumn('text') tenant!: string;
  @PrimaryColumn('integer') id!: number;
  @Column('text') name!: string;
  @Column('varchar', { length: 64 }) code!: string;
  @Column('text') status!: 'active' | 'inactive';
  @Column('integer', { nullable: true }) price!: number | null;
  @Column('integer') version!: number;
  @Column('timestamptz', { name: 'archived_at', nullable: true }) archivedAt!: Date | null;
}
```

<!-- example: src/modules/mdm/features/product/product.mapper.ts -->
```ts
import type { Product } from './product.entity';

export function summary({ id, code, name, status }: Product) {
  return { id: String(id), code, name, status };
}

export function detail(row: Product) {
  return { ...summary(row), version: row.version };
}
```

## Repository trong giao dịch

Truyền `EntityManager` từ use case vào repository. Chỉ dùng tên cột đã qua allowlist DTO, giữ giá trị tìm kiếm ở tham số bind. Tìm chuỗi con theo chữ thường để % và _ vẫn là ký tự thường. Chỉ mục B-tree thông thường không tăng tốc cách tìm này. Với danh mục lớn, đo bằng EXPLAIN và cân nhắc pg_trgm, phân trang theo cursor.

Repository sở hữu câu SQL khóa theo tenant, actor và khóa tạo, lưu phản hồi cùng sản phẩm. Service quyết định lúc mở giao dịch và đối chiếu nội dung gửi lại. Khóa bản ghi khi ghi. So phiên bản trước khi sửa, giữ nguyên giá và trường do client khác quản lý. Xóa mềm vẫn giữ mã, lịch sử và khóa ngoại. Mẫu từ chối xóa khi còn tồn khả dụng. Nếu có giữ chỗ đang mở hoặc hạn chế kế toán, bổ sung kiểm tra tương ứng trước khi xóa.

<!-- example: src/modules/mdm/features/product/product.repository.ts -->
```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { IsNull, type EntityManager } from 'typeorm';
import type { ProductSearch } from './product.dto';
import { Product } from './product.entity';
import { summary, detail } from './product.mapper';

type CreateKey = [tenant: string, actor: string, intent: string];
type Receipt = { digest: string; response: ReturnType<typeof detail> };

@Injectable()
export class ProductRepository {
  async list(tx: EntityManager, tenant: string, input: ProductSearch, countOnly: boolean) {
    const query = tx.createQueryBuilder(Product, 'p')
      .where('p.tenant = :tenant AND p.archived_at IS NULL', { tenant });
    for (const [i, filter] of input.filters.entries()) {
      const terms = filter.operator === 'CONTAIN' ? [filter] : filter.data;
      const parts = terms.map(({ field, data }, j) => {
        const key = 'q' + i + '_' + j;
        query.setParameter(key, data);
        return 'strpos(lower(p.' + field + '), lower(:' + key + ')) > 0';
      });
      query.andWhere('(' + parts.join(filter.operator === 'OR' ? ' OR ' : ' AND ') + ')');
    }
    const total = await query.getCount();
    if (countOnly) return { total };
    for (const order of input.orders) query.addOrderBy('p.' + order.field, order.direction);
    const items = await query.addOrderBy('p.id', 'ASC').offset(input.pageNumber * input.pageSize)
      .limit(input.pageSize).getMany();
    return { total, items: items.map(summary) };
  }

  async get(tx: EntityManager, tenant: string, id: number, lock = false) {
    const row = await tx.findOne(Product, {
      where: { tenant, id, archivedAt: IsNull() },
      lock: lock ? { mode: 'pessimistic_write' } : undefined,
    });
    if (!row) throw new NotFoundException();
    return row;
  }

  async lockIntent(tx: EntityManager, keys: CreateKey) {
    await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1,1))', [JSON.stringify(keys)]);
  }

  async receipt(tx: EntityManager, keys: CreateKey): Promise<Receipt | undefined> {
    const [old] = await tx.query<Receipt[]>(
      'SELECT digest,response FROM product_creates WHERE tenant=$1 AND actor=$2 AND intent=$3', keys);
    return old;
  }

  async remember(tx: EntityManager, keys: CreateKey, { digest, response }: Receipt) {
    await tx.query('INSERT INTO product_creates(tenant,actor,intent,digest,response) VALUES($1,$2,$3,$4,$5)',
      [...keys, digest, response]);
  }

  save(tx: EntityManager, row: Product) {
    return tx.save(Product, row);
  }

  async create(tx: EntityManager, tenant: string, data: Pick<Product, 'name'> & Partial<Pick<Product, 'code' | 'status'>>) {
    const [{ id }] = await tx.query<{ id: number }[]>("SELECT nextval('product_ids')::int AS id");
    await tx.insert(Product, { tenant, id, name: data.name, code: data.code ?? 'AUTO-' + id,
      status: data.status ?? 'active', version: 1 });
    return this.get(tx, tenant, id);
  }

  async starred(tx: EntityManager, tenant: string, actor: string, id: number) {
    const rows = await tx.query('SELECT 1 FROM product_stars WHERE tenant=$1 AND actor=$2 AND product_id=$3',
      [tenant, actor, id]);
    return rows.length > 0;
  }

  async star(tx: EntityManager, tenant: string, actor: string, id: number, starred: boolean) {
    await tx.query(starred
      ? 'INSERT INTO product_stars VALUES ($1,$2,$3) ON CONFLICT DO NOTHING'
      : 'DELETE FROM product_stars WHERE tenant=$1 AND actor=$2 AND product_id=$3', [tenant, actor, id]);
    return { starred };
  }
}
```

## Nghiệm thu

- [ ] Chạy được migration từ schema Sales cũ và lần chạy tiếp theo không tạo thêm thay đổi.
- [ ] Truy vấn theo tenant, lọc bản ghi đã xóa và trả DTO đã chọn trường.
- [ ] Kiểm tra yêu cầu đồng thời trên đúng engine, cả khi có dữ liệu trùng mã giữa các tenant.
