# PostgreSQL và ranh giới dữ liệu

## Migration và khóa

Mỗi bảng nghiệp vụ có tenant trong khóa chính. Khóa ngoại gồm tenant và ID liên quan để tránh ghép chéo dữ liệu. Scope là UUID ngẫu nhiên gắn với một phiên, token được lưu dưới dạng hash. Tách bảng phiên khỏi bảng đơn để thu hồi phiên vẫn giữ lịch sử. Không chạy synchronize trên dữ liệu nghiệp vụ.

<!-- example: src/database/migrations/initial.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSales1780000000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      CREATE TABLE app_sessions (
        token_hash text PRIMARY KEY, scope uuid UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
        tenant text NOT NULL, actor text NOT NULL, role text NOT NULL CHECK (role IN ('author','approver'))
      );
      CREATE TABLE mdm_customers (
        tenant text, id integer CHECK (id BETWEEN 1 AND 999999999), name text NOT NULL,
        PRIMARY KEY (tenant,id)
      );
      CREATE TABLE mdm_products (
        tenant text, id integer CHECK (id BETWEEN 1 AND 999999999), name text NOT NULL,
        price integer NOT NULL CHECK (price BETWEEN 1 AND 10000000), PRIMARY KEY (tenant,id)
      );
      CREATE TABLE inventory_stock (
        tenant text, id integer, quantity integer NOT NULL CHECK (quantity >= 0),
        PRIMARY KEY (tenant,id), FOREIGN KEY (tenant,id) REFERENCES mdm_products (tenant,id)
      );
      CREATE TABLE sales_orders (
        tenant text, id uuid, author text NOT NULL, version integer NOT NULL CHECK (version > 0),
        status text NOT NULL CHECK (status IN ('draft','submitted','approved')),
        snapshot jsonb NOT NULL, digest text NOT NULL, PRIMARY KEY (tenant,id)
      );
      CREATE TABLE sales_events (
        tenant text, order_id uuid, version integer, actor text NOT NULL,
        action text NOT NULL CHECK (action IN ('save','submit','approve')),
        request_id uuid UNIQUE NOT NULL, occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        PRIMARY KEY (tenant,order_id,version),
        FOREIGN KEY (tenant,order_id) REFERENCES sales_orders (tenant,id)
      );
    `);
  }

  async down() {
    throw new Error('Forward-only migration. Restore a verified backup to recover data.');
  }
}
```

Migration khởi tạo dành cho schema mới. Với hệ thống đang chạy, thêm cột tương thích trước, ghi song song khi cần, backfill theo lô và kiểm tra sai lệch trước khi siết ràng buộc. Giữ bản cũ đọc được cho đến khi hết cửa sổ rollback. Kiểm thử khôi phục từ bản sao. Không tự xóa bảng khi ứng dụng khởi động.

Không sửa migration đã chạy. Khi thêm lệnh Sales mới, mở rộng ràng buộc bằng một migration riêng và chạy trước khi phát hành bản ứng dụng ghi giá trị mới. Bản cũ vẫn ghi được vì các giá trị trước đó còn hợp lệ. Với bảng lớn, thêm ràng buộc bằng `NOT VALID` rồi `VALIDATE CONSTRAINT` ở bước sau để rút ngắn thời gian khóa.

<!-- example: src/database/migrations/sales-reject.ts -->
```ts
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SalesReject1780000004000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`ALTER TABLE sales_events
      DROP CONSTRAINT sales_events_action_check,
      ADD CONSTRAINT sales_events_action_check CHECK (action IN ('save','submit','approve','reject'))`);
  }

  async down() { throw new Error('Forward-only migration. Recorded reject events must stay readable.'); }
}
```

## Tra cứu MDM

Sau [migration Product](product-data.md), chỉ trả mặt hàng còn hoạt động, chưa xóa và có giá niêm yết. Cùng điều kiện áp dụng khi gửi và duyệt. Đọc danh mục theo tenant, giới hạn 500 khách hàng và 500 mặt hàng cho ví dụ.

Không cắt danh mục trong im lặng. Truy vấn lấy thêm một dòng để biết còn dữ liệu hay không rồi trả `hasMore`, giao diện báo cho người dùng tại ô chọn. Khi mở đơn đã lưu, luôn thêm khách hàng và mặt hàng của đơn còn bán được dù nằm ngoài giới hạn. Nếu bỏ bước này, một mặt hàng cũ được mở bán lại có thể đẩy mặt hàng cuối ra khỏi danh mục, và người duyệt không duyệt được đơn dù giá và tồn còn đúng. Khi người dùng cần chọn mặt hàng ngoài giới hạn, chuyển sang tìm kiếm theo trang ở server.

Giữ giá trong snapshot của đơn. Ví dụ yêu cầu giá còn hiệu lực lúc duyệt. Dự án cam kết giá lúc gửi cần thêm chính sách báo giá và thời hạn riêng.

<!-- example: src/modules/mdm/features/directory/directory.service.ts -->
```ts
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

type Customer = { id: string; name: string };
type Product = Customer & { price: number };
type Selected = { customerId: string; lines: { id: string }[] };

const limit = 500;
const customer = 'SELECT id::text AS id, name FROM mdm_customers WHERE tenant=$1';
const product = `SELECT id::text AS id, name, price FROM mdm_products
  WHERE tenant=$1 AND archived_at IS NULL AND status='active' AND price IS NOT NULL`;

@Injectable()
export class Directory {
  async list(tx: EntityManager, tenant: string, selected?: Selected) {
    const customers = await tx.query<Customer[]>(customer + ' ORDER BY mdm_customers.id LIMIT $2', [tenant, limit + 1]);
    const items = await tx.query<Product[]>(product + ' ORDER BY mdm_products.id LIMIT $2', [tenant, limit + 1]);
    const hasMore = { customers: customers.length > limit, items: items.length > limit };
    customers.splice(limit);
    items.splice(limit);
    // An open order keeps its own rows, even beyond the limit.
    if (selected && hasMore.customers && !customers.some(row => row.id === selected.customerId)) {
      customers.push(...await tx.query<Customer[]>(customer + ' AND id=$2', [tenant, selected.customerId]));
    }
    if (selected && hasMore.items) {
      const listed = new Set(items.map(row => row.id));
      const missing = selected.lines.map(line => line.id).filter(id => !listed.has(id));
      items.push(...await tx.query<Product[]>(product + ' AND id=ANY($2::int[]) ORDER BY mdm_products.id', [tenant, missing]));
    }
    return { customers, items, hasMore };
  }

  async prices(tx: EntityManager, tenant: string, customerId: string, ids: string[]) {
    const customers = await tx.query(`SELECT 1 FROM mdm_customers
      WHERE tenant=$1 AND id=$2 FOR SHARE`, [tenant, customerId]);
    if (!customers.length) throw new UnprocessableEntityException('CUSTOMER');
    const rows = await tx.query<Pick<Product, 'id' | 'price'>[]>(`
      SELECT id::text AS id, price FROM mdm_products
      WHERE tenant=$1 AND archived_at IS NULL AND status='active' AND price IS NOT NULL
        AND id=ANY($2::int[]) ORDER BY mdm_products.id FOR SHARE`, [tenant, ids]);
    return new Map(rows.map(row => [row.id, row.price]));
  }
}
```

## Giữ kho theo lô

Khi một SKU mới chưa có dòng tồn kho, trả số khả dụng bằng 0 để form vẫn hiển thị được các mặt hàng khác. Lúc gửi, kiểm tra tồn hiện tại để phát hiện sớm sai lệch. Tới lúc duyệt, khóa các SKU theo thứ tự mã cố định trước khi cập nhật theo lô. Câu ghi chỉ trừ nếu đủ. Nếu thiếu một mã, ném lỗi để giao dịch rollback cả những dòng vừa cập nhật. Không ghi số tồn tuyệt đối do trình duyệt tính.

<!-- example: src/modules/inventory/features/stock/stock.module.ts -->
```ts
import { ConflictException, Injectable, Module } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

type Demand = { id: string; quantity: number };

@Injectable()
export class Stock {
  async read(tx: EntityManager, tenant: string, ids: string[]): Promise<Record<string, number>> {
    const rows = await tx.query<Demand[]>(`SELECT id::text AS id, quantity FROM inventory_stock
      WHERE tenant=$1 AND id=ANY($2::int[])`, [tenant, ids]);
    const stock = new Map(rows.map(row => [row.id, row.quantity]));
    return Object.fromEntries(ids.map(id => [id, stock.get(id) ?? 0]));
  }

  async check(tx: EntityManager, tenant: string, lines: Demand[]) {
    const stock = await this.read(tx, tenant, lines.map(line => line.id));
    if (lines.some(line => (stock[line.id] ?? 0) < line.quantity)) {
      throw new ConflictException('INSUFFICIENT_STOCK');
    }
  }

  async hasAvailable(tx: EntityManager, tenant: string, id: number) {
    const [row] = await tx.query<{ quantity: number }[]>(`SELECT quantity FROM inventory_stock
      WHERE tenant=$1 AND id=$2 FOR UPDATE`, [tenant, id]);
    return (row?.quantity ?? 0) > 0;
  }

  async reserve(tx: EntityManager, tenant: string, lines: Demand[]) {
    const ids = lines.map(line => line.id);
    await tx.query(`SELECT id FROM inventory_stock WHERE tenant=$1 AND id=ANY($2::int[])
      ORDER BY id FOR UPDATE`, [tenant, ids]);
    const changed = await tx.query<{ id: number }[]>(`
      WITH held AS (
        UPDATE inventory_stock AS s SET quantity=s.quantity-d.qty
        FROM unnest($2::int[], $3::int[]) AS d(id,qty)
        WHERE s.tenant=$1 AND s.id=d.id AND d.qty>0 AND s.quantity>=d.qty
        RETURNING s.id
      ) SELECT id FROM held`, [tenant, ids, lines.map(line => line.quantity)]);
    if (changed.length !== lines.length) throw new ConflictException('INSUFFICIENT_STOCK');
  }
}

@Module({ providers: [Stock], exports: [Stock] })
export class InventoryModule {}
```

Số lượng ở đây là phần khả dụng sau khi giữ. Luồng giao hàng, trả hàng và hết hạn giữ cần thêm sổ biến động và khóa chống lặp cho từng lần hoàn. Khi có nhiều kho, thêm mã kho vào cả định danh và thứ tự khóa.

## Nghiệm thu

- [ ] Chạy migration trên PostgreSQL sạch và kiểm tra lần chạy sau.
- [ ] Danh mục vượt giới hạn trả `hasMore`. Đơn có mặt hàng ngoài giới hạn vẫn mở và duyệt được từ cả hai giao diện.
- [ ] Giá hoặc khách hàng không hợp lệ không thay đổi đơn.
- [ ] Hai đơn tranh cùng tồn không làm số lượng âm. Thiếu một dòng giữ nguyên các dòng khác.
