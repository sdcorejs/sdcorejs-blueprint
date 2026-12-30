# Đơn hàng nhiều bước

## Quyền sở hữu

Host ghép dữ liệu đã xác thực với thao tác lưu. Sales giữ một editor cho mỗi đơn. Dùng chung [mô hình dòng hàng](../react/project-structure/order-editor.md) viết bằng TypeScript thuần. MDM cung cấp entry lookups cho khách hàng và sản phẩm, Inventory sở hữu kiểm tra số lượng. Các block này được trích cho cả hai consumer. Host Angular quản lý router và đăng ký bảo vệ bản nháp. Không đưa đơn hàng vào provider toàn cục.

## Bảng và drawer

Để kiểm chứng hợp đồng chung, màn Sales độc lập dùng HTML gốc và Angular OnPush. Màn Product vẫn kiểm chứng Core UI. Drawer chỉ quản lý từ khóa tìm kiếm và focus. Khi danh mục trả `hasMore`, báo tại ô chọn khách hàng và ô tìm sản phẩm rằng danh mục có thể còn dữ liệu khác. Escape đóng drawer mà giữ nguyên dòng. Mỗi dòng có mã ổn định. Dùng nhãn gắn với sản phẩm cho số lượng, chiết khấu. Khi nhập sai hoặc vượt kho, khóa bước xác nhận và giữ dữ liệu. Tệp .txt được kiểm UTF-8, kích thước tối đa 4 KiB, gửi dưới dạng nội dung văn bản cùng đơn. Dùng vùng lưu riêng có kiểm soát cho tệp lớn.

<!-- example: src/modules/sales/order-form.component.ts -->
```ts
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, effect, inject, input, signal } from '@angular/core';
import type { OrderEditor } from './order';

@Component({
  selector: 'sales-order-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; padding: 1rem; max-width: 60rem; margin: auto; }
    dialog { margin: 0 0 0 auto; height: 100%; max-width: 90vw; }
    input[type=file], select { max-width: 95%; box-sizing: border-box; }
    fieldset { min-width: 0; } .lines { overflow-x: auto; }
    button, select, input { margin: .3rem; padding: .4rem; }
    .actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: .6rem; }
    .actions button { margin: 0; }
    table { width: 100%; } th, td { padding: .3rem; text-align: left; }
    input[type=number] { width: 6rem; } pre { white-space: pre-wrap; overflow-wrap: anywhere; }
  `],
  template: `
    @let e = editor();
    @let s = e.state;
    @let order = s.order;
    <h1>{{ s.review ? 'Kiểm tra đơn hàng' : 'Lập đơn hàng' }}</h1>
    <fieldset [disabled]="s.busy" [attr.aria-busy]="s.busy">
      <legend>{{ s.review ? 'Bước 2 · Xác nhận' : 'Bước 1 · Nhập liệu' }}</legend>
      @if (s.review) {
        <p>Khách hàng · {{ e.customer }}</p>
      } @else {
        <label>Khách hàng
          <select #customer (change)="e.change({ customerId: customer.value })">
            <option value="">Chọn khách hàng</option>
            @for (c of e.catalog.customers; track c.id) {
              <option [value]="c.id" [selected]="c.id === order.customerId">{{ c.name }}</option>
            }
          </select>
        </label>
        @if (e.catalog.hasMore?.customers) {
          <p>Đang hiện {{ e.catalog.customers.length }} khách hàng. Danh mục có thể còn khách hàng khác.</p>
        }
        <button type="button" (click)="drawer.showModal()">Thêm sản phẩm</button>
      }
      <div class="lines"><table>
        <caption>Dòng hàng</caption>
        <thead><tr>
          <th scope="col">Sản phẩm</th><th scope="col">Đơn giá</th><th scope="col">Số lượng</th>
          <th scope="col">Giảm %</th><th scope="col"></th>
        </tr></thead>
        <tbody>
          @for (line of order.lines; track line.id) {
            <tr>
              <th scope="row">{{ e.product(line.id) }}</th><td>{{ line.price }}</td>
              @if (s.review) {
                <td>{{ line.quantity }}</td><td>{{ line.discount }}</td><td></td>
              } @else {
                <td><input #qty type="number" min="1" max="10000" [value]="line.quantity"
                  [attr.aria-label]="'Số lượng ' + e.product(line.id)"
                  (input)="e.edit(line.id, 'quantity', qty.valueAsNumber)"></td>
                <td><input #discount type="number" min="0" max="30" [value]="line.discount"
                  [attr.aria-label]="'Giảm % ' + e.product(line.id)"
                  (input)="e.edit(line.id, 'discount', discount.valueAsNumber)"></td>
                <td><button type="button" (click)="e.remove(line.id)">Xóa dòng</button></td>
              }
            </tr>
          }
        </tbody>
      </table></div>
      <p>Tổng cộng · {{ e.total }} VND</p>
      @if (!s.review) {
        <label>Đính kèm <input #file type="file" accept=".txt"
          (change)="e.attach(file.files?.item(0) ?? undefined); file.value = ''"></label>
      }
      @if (order.attachment; as file) {
        <details><summary>{{ file.name }}</summary><pre>{{ file.text }}</pre>
          @if (!s.review) { <button type="button" (click)="e.change({ attachment: null })">Xóa tệp</button> }
        </details>
      }
      @if (e.editable) {
        <div class="actions">
          @if (s.review) {
            <button type="button" (click)="e.review(false)">Sửa đơn</button>
            <button type="button" (click)="e.send('submit')">Gửi duyệt</button>
          } @else {
            <button type="button" (click)="e.send('save')">Lưu nháp</button>
            <button type="button" (click)="e.review(true)">Kiểm tra đơn</button>
          }
        </div>
      }
      @if (e.catalog.role === 'approver' && order.status === 'submitted') {
        <div class="actions">
          <button type="button" (click)="e.send('reject')">Trả lại đơn</button>
          <button type="button" (click)="e.send('approve')">Duyệt đơn</button>
        </div>
      }
    </fieldset>
    @if (s.error) { <p role="alert">{{ s.error }}</p> }
    <p role="status">{{ s.notice }}</p>
    @if (e.reopenable) { <a [href]="path() + '?order=' + order.id">Mở đơn đã lưu</a> }
    <dialog #drawer aria-label="Chọn sản phẩm">
      <button type="button" (click)="drawer.close()">Đóng</button>
      <label>Tìm sản phẩm <input #search (input)="term.set(search.value)"></label>
      @if (e.catalog.hasMore?.items) {
        <p>Chỉ tìm trong {{ e.catalog.items.length }} mặt hàng đang hiện. Danh mục có thể còn mặt hàng khác.</p>
      }
      <ul>
        @for (item of e.search(term()); track item.id) {
          <li><button type="button" [disabled]="e.contains(item.id)" (click)="e.add(item); drawer.close()">
            {{ item.name }} · Còn {{ e.catalog.stock[item.id] }}
          </button></li>
        }
      </ul>
    </dialog>
  `,
})
export class OrderFormComponent {
  readonly path = input.required<string>();
  readonly editor = input.required<OrderEditor>();
  protected readonly term = signal('');
  constructor() {
    const detector = inject(ChangeDetectorRef);
    effect(cleanup => cleanup(this.editor().subscribe(() => detector.markForCheck())));
  }
}
```

## Bước xác nhận

Trong nhóm tác vụ cuối mỗi bước, đặt nút chính ở cuối thứ tự Tab và ngoài cùng bên phải, kể cả khi xuống dòng. Lưu nháp đứng trước Kiểm tra đơn, Sửa đơn trước Gửi duyệt và Trả lại đơn trước Duyệt đơn.

Giữ nguyên editor khi quay lại bước nhập. Khóa toàn bộ fieldset trong lúc đọc tệp hoặc lưu. Kiểm tra bản ghi và phiên bản phản hồi trước khi đánh dấu sạch. Chỉ người duyệt có quyền mới thấy thao tác duyệt và trả lại trên đơn đã gửi. Khi giá hoặc tồn đã đổi, người duyệt trả đơn về nháp để người lập sửa. Backend quyết định quyền cuối cùng.

## Mở đơn trực tiếp

Mở `/sales/order` hoặc `/sales/order?order=<uuid>`. Đường dẫn do host mount. Đọc danh mục và quyền từ API riêng cùng origin, sau đó mới lấy đơn theo phạm vi phiên. Khi mở đơn đã lưu, gửi kèm mã đơn để [danh mục](../nestjs/persistence.md#tra-cứu-mdm) luôn có khách hàng và mặt hàng của đơn. Khi bỏ trang, hủy lượt đọc và gỡ đăng ký dirty. Entry Sales của consumer nối REGISTER_ORDER với SdUnsavedChangesService và sdUnsavedChangesGuard. Host thực hiện xác thực và bảo vệ CSRF tại gateway. Không tin phạm vi hay quyền do browser gửi.

<!-- example: src/modules/sales/order-page.component.ts -->
```ts
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, InjectionToken, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { OrderEditor, blankOrder, persistOrder, readCatalog, readOrder, validOrderId } from './order';
import { OrderFormComponent } from './order-form.component';

export const REGISTER_ORDER = new InjectionToken<(dirty: () => boolean) => () => void>('Register order');

@Component({
  selector: 'sales-order-page',
  imports: [OrderFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (editor(); as current) {
      <sales-order-form [path]="path" [editor]="current" />
    } @else if (error()) {
      <p role="alert">{{ error() }}</p>
    } @else {
      <p role="status">Đang mở đơn…</p>
    }
  `,
})
export class OrderPageComponent {
  protected readonly path = inject(DOCUMENT).location.pathname;
  protected readonly editor = signal<OrderEditor | null>(null);
  protected readonly error = signal('');
  readonly #isDirty = signal(false);

  constructor() {
    const controller = new AbortController();
    const unregister = inject(REGISTER_ORDER)(this.#isDirty);
    const ids = inject(ActivatedRoute).snapshot.queryParamMap.getAll('order');
    const destroy = inject(DestroyRef);
    let unsubscribe: (() => void) | undefined;
    destroy.onDestroy(() => { controller.abort(); unsubscribe?.(); unregister(); });
    const load = async (path: string, scope?: string) => {
      const result = await fetch('/api/sales/' + path, {
        cache: 'no-store', redirect: 'error', headers: scope ? { 'X-View-Scope': scope } : {},
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      });
      if (!result.ok) throw new Error();
      return result.json();
    };
    const open = async () => {
      const id = ids[0];
      if (ids.length && (ids.length !== 1 || !validOrderId(id))) throw new Error();
      const catalog = readCatalog(await load(id ? 'directory?order=' + id : 'directory'));
      if (!id && catalog.role !== 'author') throw new Error();
      const initial = id ? readOrder(await load(id, catalog.scope), id) : blankOrder(crypto.randomUUID());
      if (destroy.destroyed) return;
      const editor = new OrderEditor(catalog, initial, persistOrder(catalog.scope));
      unsubscribe = editor.subscribe(() => this.#isDirty.set(editor.dirty));
      this.editor.set(editor);
    };
    void open().catch(() => {
      if (!destroy.destroyed) this.error.set('Không thể mở đơn. Kiểm tra quyền và mã đơn.');
    });
  }
}
```

## Kiểm tra vận hành

Ứng dụng Angular gửi cùng lệnh Sales như Next.js. Backend kiểm quyền theo tenant và người lập. Khi duyệt, ghi audit cùng giao dịch với giữ kho và phiên bản. Tra X-Request-ID từ gateway để đối chiếu log, không ghi nội dung tệp hay đơn. Kiểm tra tải trên [hai tiến trình API](../react/nextjs/operations.md#hai-tiến-trình-và-audit), thu hồi phiên và rollback khi thiếu một dòng. Frontend không tự trừ tồn lần nữa khi nhận snapshot mới. [Kiểm thử tích hợp](../nestjs/testing.md#hai-giao-diện) dùng thêm NestJS và PostgreSQL để lập đơn ở Angular, duyệt ở Next.js và đổi vai trò hai giao diện.

## Nghiệm thu

- [ ] Mở thẳng trang Sales chưa qua MDM. Tìm sản phẩm, thêm và xóa dòng bằng bàn phím.
- [ ] Vượt kho giữ nguyên bước nhập. Quay lại từ bước xác nhận giữ dòng và tệp.
- [ ] Đọc lại đơn đã lưu và duyệt bằng một người khác, kể cả khi mặt hàng nằm ngoài giới hạn danh mục.
- [ ] Duyệt đồng thời chỉ ghi một lần và có thể truy vết qua request ID.
