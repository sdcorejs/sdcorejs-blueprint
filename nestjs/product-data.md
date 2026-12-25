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

## Thời hạn khóa tạo sản phẩm

Bảng `product_creates` lớn dần theo số lần tạo nên cần thời điểm tạo để dọn. Migration dưới đây chỉ mở rộng. Bản API trước không ghi cột mới vẫn chạy được nhờ giá trị mặc định. Hàng cũ nhận thời điểm chạy migration nên được giữ thêm trọn một kỳ. PostgreSQL không ghi lại bảng khi thêm cột với mặc định `now()`, nhưng tạo chỉ mục có chặn ghi. Với bảng lớn, tách chỉ mục sang bước riêng dùng `CREATE INDEX CONCURRENTLY` ngoài giao dịch.

<!-- example: src/database/migrations/product-receipt-age.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProductReceiptAge1780000005000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      ALTER TABLE product_creates ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
      CREATE INDEX product_creates_age ON product_creates(created_at);
    `);
  }

  async down() { throw new Error('Forward-only migration. The previous release works with this column.'); }
}
```

Thời hạn giữ khóa phải dài hơn thời gian sống tối đa của phiên. Form giữ khóa trong suốt phiên đã mở nó. Nếu xóa sớm, lần gửi lại sẽ tạo thêm một sản phẩm trùng. Mẫu giữ 30 ngày. Khi API có client gửi lại lâu hơn, chẳng hạn hàng đợi ngoại tuyến, tính thời hạn theo client đó.

Hẹn giờ chạy `node dist/main.js prune` mỗi ngày. Mỗi lần chạy xóa tối đa 20 lô, mỗi lô 1000 khóa trong một câu SQL ngắn, phần còn lại để lần sau. Tài khoản worker cần quyền đọc và xóa trên `product_creates`. Tài khoản API không cần quyền xóa.

<!-- example: src/workers/receipts.worker.ts -->
```ts
import type { DataSource } from 'typeorm';

// Longer than any session. Sending a deleted key again creates a second product.
const retentionDays = 30;
const batch = 1000;

export async function pruneReceipts(db: DataSource) {
  const result = { deleted: 0 };
  for (let i = 0; i < 20; i++) {
    const [{ deleted }] = await db.query<{ deleted: number }[]>(`WITH expired AS (
        SELECT tenant,actor,intent FROM product_creates
        WHERE created_at < now()-make_interval(days => $1) ORDER BY created_at LIMIT $2
      ), removed AS (
        DELETE FROM product_creates AS p USING expired AS e
        WHERE p.tenant=e.tenant AND p.actor=e.actor AND p.intent=e.intent
        RETURNING p.intent
      ) SELECT count(*)::int AS deleted FROM removed`, [retentionDays, batch]);
    result.deleted += deleted;
    if (deleted < batch) break;
  }
  return result;
}
```

## Audit Product với Core

Mẫu khởi tạo bảng `"action-history"` lần đầu vì schema Sales cũ chưa dùng module này. Bổ sung thời điểm tạo và sửa theo hai bước để hàng cũ chưa rõ thời điểm vẫn là NULL. Khi có nguồn lịch sử tin cậy, backfill riêng rồi mới yêu cầu NOT NULL. Cột `archived_at` hiện hữu tiếp tục lưu `deletedAt`.

Nếu host đã có bảng Core 1.3, giữ dữ liệu hiện hữu và dùng migration nâng cấp `AuditLogResources1797100000001` của Core sau khi kiểm tra tenant trên dữ liệu cũ. Chỉ dùng một đường tạo hoặc nâng cấp cho mỗi bảng. Chạy thử trên bản sao trước khi triển khai. Tài khoản API cần quyền ghi mới trên bảng audit, không cần quyền sửa hoặc xóa lịch sử.

<!-- example: src/database/migrations/product-audit.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProductAudit1780000003000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      ALTER TABLE mdm_products ADD COLUMN created_at timestamptz, ADD COLUMN updated_at timestamptz;
      ALTER TABLE mdm_products ALTER COLUMN created_at SET DEFAULT now(),
        ALTER COLUMN updated_at SET DEFAULT now();
      CREATE TABLE "action-history" (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "tenantCode" varchar(64) NOT NULL, "table" varchar(256) NOT NULL, "tableId" varchar(256) NOT NULL,
        "userId" varchar(256), username varchar(64), "fullName" varchar(256),
        action varchar(128), "actorType" varchar(16), "requestId" varchar(256), "correlationId" varchar(256),
        "occurredAt" timestamptz, type varchar(32) NOT NULL,
        "fromData" jsonb, "toData" jsonb, note varchar(1024), "createdAt" timestamp NOT NULL DEFAULT now()
      );
      CREATE INDEX audit_by_resource ON "action-history" ("tenantCode","table","tableId","createdAt");
      CREATE INDEX audit_by_id ON "action-history" ("tableId");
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
import { ProductAudit1780000003000 } from './migrations/product-audit';
import { SalesReject1780000004000 } from './migrations/sales-reject';
import { ProductReceiptAge1780000005000 } from './migrations/product-receipt-age';

export const migrations = [
  InitialSales1780000000000, Product1780000001000, Outbox1780000002000, ProductAudit1780000003000,
  SalesReject1780000004000, ProductReceiptAge1780000005000,
];

@Module({})
export class DatabaseModule {
  static register(url: string): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [TypeOrmModule.forRoot({
        type: 'postgres', url, autoLoadEntities: true, synchronize: false,
        migrations, retryAttempts: 1, installExtensions: false, uuidExtension: 'pgcrypto',
        extra: { connectionTimeoutMillis: 3000, statement_timeout: 5000, lock_timeout: 3000 },
      })],
    };
  }
}
```

## Entity và mapper

Entity ánh xạ kiểu lưu trữ. Mapper chọn trường công khai theo từng mục đích, chuyển ID số thành chuỗi cho cả hai UI. Tránh lan truyền entity qua HTTP khi thêm cột nội bộ. Dùng ContextService của Core để lấy actor đã xác minh ở Identity. `@Scoped` kết hợp với strategy bắt buộc tenant khi ghi qua Core. Các truy vấn riêng vẫn truyền tenant tường minh.

Dùng `createdAt`, `updatedAt`, `deletedAt` cho các sự kiện trên bản ghi. Dùng `expiresAt` cho hạn hiệu lực và chỉ dùng `expiredAt` khi ghi nhận sự kiện hết hạn thực tế. `occurredAt` của audit chỉ thời điểm xảy ra hành động, `createdAt` chỉ thời điểm lưu log. Với actor UUID có thể dùng `WithAudit` và `createdBy`, `updatedBy` của Core. Ở đây actor là mã text nên lưu người thực hiện trong audit. Giá dành cho Sales được loại khỏi truy vấn Product và cấu hình che trong audit.

<!-- example: src/modules/mdm/features/product/product.entity.ts -->
```ts
import { Scoped } from '@sdcorejs/nestjs/core';
import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryColumn, UpdateDateColumn, VersionColumn } from 'typeorm';

@Entity('mdm_products')
export class Product {
  @Scoped() @PrimaryColumn('text') tenant!: string;
  @PrimaryColumn('integer') id!: number;
  @Column('text') name!: string;
  @Column('varchar', { length: 64 }) code!: string;
  @Column('text') status!: 'active' | 'inactive';
  @Column('integer', { nullable: true, select: false }) price?: number | null;
  @VersionColumn({ type: 'integer' }) version!: number;
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at', nullable: true }) createdAt!: Date | null;
  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at', nullable: true }) updatedAt!: Date | null;
  @DeleteDateColumn({ type: 'timestamptz', name: 'archived_at', nullable: true }) deletedAt!: Date | null;
}
```

<!-- example: src/modules/mdm/features/product/product.mapper.ts -->
```ts
import type { ActionFlags } from '@sdcorejs/nestjs/core';
import type { Product } from './product.entity';

export function actions(write: boolean, quantity: number | undefined): Required<ActionFlags<'update' | 'archive' | 'star'>> {
  return { canUpdate: write, canArchive: write && quantity === 0, canStar: write };
}

export function summary({ id, code, name, status }: Product) {
  return { id: String(id), code, name, status };
}

export function detail(row: Product) {
  return { ...summary(row), version: row.version };
}
```

## Repository trong giao dịch

Truyền `QueryRunner` vào các lệnh Core, dùng `runner.manager` cho SQL trong cùng giao dịch. Một lớp nội bộ giữ các phương thức ghi của Core, module chỉ thấy thao tác mà Product cho phép. Với khóa ghép `(tenant, id)`, dùng `idType: 'integer'` và tắt bypass. Core chèn bản ghi theo ID do sequence cấp, tự điền tenant, so version khi sửa và tăng version khi xóa mềm. `logHistory: 'required'` buộc giao dịch thất bại nếu thiếu recorder hoặc không ghi được audit.

Chỉ dùng tên cột đã qua allowlist DTO, giữ giá trị tìm kiếm ở tham số bind. Tìm chuỗi con theo chữ thường để % và _ vẫn là ký tự thường. Chỉ mục B-tree thông thường không tăng tốc cách tìm này. Với danh mục lớn, đo bằng EXPLAIN và cân nhắc pg_trgm, phân trang theo cursor.

Repository sở hữu câu SQL khóa theo tenant, actor và khóa tạo, lưu phản hồi cùng sản phẩm. Service quyết định lúc mở giao dịch và đối chiếu nội dung gửi lại. Khóa bản ghi khi ghi. So phiên bản trước khi sửa, giữ nguyên giá và trường do client khác quản lý. Xóa mềm vẫn giữ mã, lịch sử và khóa ngoại. Mẫu từ chối xóa khi còn tồn khả dụng. Nếu có giữ chỗ đang mở hoặc hạn chế kế toán, bổ sung kiểm tra tương ứng trước khi xóa.

<!-- example: src/modules/mdm/features/product/product.repository.ts -->
```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { ContextService } from '@sdcorejs/nestjs';
import { BaseRepository } from '@sdcorejs/nestjs/core';
import { AuditLogService } from '@sdcorejs/nestjs/features';
import { DataSource, IsNull, type EntityManager, type QueryRunner } from 'typeorm';
import type { ProductInput, ProductSearch } from './product.dto';
import { Product } from './product.entity';
import { summary, detail } from './product.mapper';

type CreateKey = [tenant: string, actor: string, intent: string];
type Receipt = { digest: string; response: ReturnType<typeof detail> };

class ProductRows extends BaseRepository<Product> {
  constructor(db: DataSource, contextService: ContextService, historyRecorder: AuditLogService) {
    super(Product, db, {
      idType: 'integer', contextService, logHistory: 'required', historyRecorder,
      tenancyStrategy: {
        getCurrentScope: ctx => ({ tenant: ctx.tenant }),
        shouldBypass: () => false,
      },
    });
  }
}

@Injectable()
export class ProductRepository {
  private readonly rows: ProductRows;
  constructor(db: DataSource, context: ContextService, history: AuditLogService) {
    this.rows = new ProductRows(db, context, history);
  }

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
      where: { tenant, id, deletedAt: IsNull() },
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

  async create(runner: QueryRunner, data: ProductInput) {
    const [{ id }] = await runner.manager.query<{ id: number }[]>("SELECT nextval('product_ids')::int AS id");
    return this.rows.create({ id, name: data.name, code: data.code ?? 'AUTO-' + id,
      status: data.status ?? 'active', version: 1 }, runner);
  }

  update(runner: QueryRunner, row: Product, data: ProductInput) {
    return this.rows.updateVersioned(row.id, { name: data.name, status: data.status ?? row.status },
      { expectedVersion: row.version, transaction: runner });
  }

  archive(runner: QueryRunner, id: number) {
    return this.rows.softDelete(id, runner);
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

- [ ] Ghi audit theo tenant và request của lần ghi thành công. Mô phỏng lỗi audit để kiểm tra rollback.
- [ ] Chạy được migration từ schema Sales cũ và lần chạy tiếp theo không tạo thêm thay đổi.
- [ ] Bản API trước vẫn ghi được khóa tạo sau migration. Lệnh dọn chỉ xóa khóa quá thời hạn.
- [ ] Truy vấn theo tenant, lọc bản ghi đã xóa và trả DTO đã chọn trường.
- [ ] Kiểm tra yêu cầu đồng thời trên đúng engine, cả khi có dữ liệu trùng mã giữa các tenant.
