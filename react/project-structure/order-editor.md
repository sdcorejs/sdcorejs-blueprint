# Đơn hàng nhiều bước

## Chọn khách hàng và sản phẩm

Sales sở hữu bản nháp. MDM công bố dữ liệu tra cứu qua entry riêng, Inventory trả số lượng khả dụng theo mã. Host truyền dữ liệu đã kiểm quyền vào Sales. Danh mục có giới hạn. Khi `hasMore` bật, form báo ngay tại ô chọn rằng danh mục có thể còn dữ liệu khác, để người dùng không hiểu nhầm là mặt hàng không tồn tại. Ví dụ dùng cùng các block TypeScript thuần cho Angular và React. Không cần cài React trong Angular. Không import trang hay service private của module khác.

<!-- example: src/modules/mdm/lookups/index.ts -->
```ts
export type Customer = { id: string; name: string };
export type Item = { id: string; name: string; price: number };
export type Directory = {
  customers: Customer[]; items: Item[];
  /** Missing when the API is older than this field. */
  hasMore?: { customers: boolean; items: boolean };
};

export function matches<T extends Customer>(rows: T[], query: string) {
  const term = query.trim().toLocaleLowerCase('vi');
  return rows.filter(row => row.name.toLocaleLowerCase('vi').includes(term));
}
```

## Kiểm tra tồn kho

Giá là số nguyên VND. Số tồn chỉ giúp phát hiện sớm lỗi. Backend kiểm tra lại tại thời điểm duyệt và giữ kho nguyên tử. Đọc số lượng bằng 0 khác với chưa có dữ liệu.

<!-- example: src/modules/inventory/index.ts -->
```ts
export type Availability = Record<string, number>;

export function available(stock: Availability, id: string, quantity: number) {
  return Object.hasOwn(stock, id) && Number.isSafeInteger(stock[id]) &&
    Number.isSafeInteger(quantity) && quantity > 0 && quantity <= stock[id];
}
```

## Bản nháp và dòng hàng

Mỗi SKU có một dòng ổn định. Có thể sửa số lượng, chiết khấu từ 0 đến 30 phần trăm và xóa dòng. Làm tròn từng dòng tới VND rồi mới cộng. Bản nháp hợp lệ được lưu riêng tư ở server. Kiểm lại tồn khi chuyển bước. Với đơn vượt giới hạn mẫu 500 dòng, tách lô tải và kiểm tra trên server.

Giá hoặc tồn có thể đổi sau khi đơn đã gửi. Khi đó người duyệt trả đơn về nháp bằng lệnh `reject`. Lệnh này không kiểm giá và tồn ở client. Người lập mở lại đơn, xóa dòng sai giá rồi thêm lại để lấy giá mới.

<!-- example: src/modules/sales/order.ts -->
```ts
import { matches, type Directory, type Item } from '../mdm/lookups';
import { available, type Availability } from '../inventory';

export type Catalog = Directory & { stock: Availability; role: 'author' | 'approver'; scope: string };
type Line = { id: string; price: number; quantity: number; discount: number };
type Attachment = { name: string; text: string };
export type Order = {
  id: string; version: number; status: 'draft' | 'submitted' | 'approved';
  customerId: string; lines: Line[]; attachment: Attachment | null;
};
export type Command = 'save' | 'submit' | 'approve' | 'reject';
const results = {
  save: { status: 'draft', notice: 'Đã lưu bản nháp.' },
  submit: { status: 'submitted', notice: 'Đã gửi duyệt.' },
  approve: { status: 'approved', notice: 'Đã duyệt và giữ kho.' },
  reject: { status: 'draft', notice: 'Đã trả đơn về nháp.' },
} as const;
export type Persist = (order: Order, command: Command) => Promise<Order>;
export function blankOrder(id: string): Order {
  return { id, version: 0, status: 'draft', customerId: '', lines: [], attachment: null };
}
export function amount(line: Line) {
  return Math.round(line.quantity * line.price * (100 - line.discount) / 100);
}
export function issue(order: Order, catalog: Catalog) {
  if (!catalog.customers.some(row => row.id === order.customerId)) return 'Chọn khách hàng.';
  if (!order.lines.length || order.lines.length > 500) return 'Đơn cần từ 1 đến 500 dòng.';
  const items = new Map(catalog.items.map(row => [row.id, row.price]));
  const seen = new Set<string>();
  for (const line of order.lines) {
    if (seen.has(line.id) || !items.has(line.id)) return 'Kiểm tra mã sản phẩm.';
    if (items.get(line.id) !== line.price) return 'Giá đã đổi. Xóa dòng rồi thêm lại để lấy giá mới.';
    seen.add(line.id);
    if (!available(catalog.stock, line.id, line.quantity) || line.quantity > 10000) return 'Kiểm tra số lượng và tồn kho.';
    if (!Number.isInteger(line.discount) || line.discount < 0 || line.discount > 30) return 'Chiết khấu từ 0 đến 30%.';
  }
  return '';
}

export class OrderEditor {
  readonly #listeners = new Set<() => void>();
  readonly #products: Map<string, Item>;
  #saved: Order;
  #state: { order: Order; review: boolean; busy: boolean; error: string; notice: string };
  constructor(readonly catalog: Catalog, order: Order, readonly persist: Persist) {
    this.#products = new Map(catalog.items.map(row => [row.id, row]));
    this.#saved = order;
    this.#state = { order, review: order.status !== 'draft', busy: false, error: '', notice: '' };
  }
  snapshot = () => this.#state;
  subscribe = (fn: () => void) => {
    this.#listeners.add(fn);
    return () => { this.#listeners.delete(fn); };
  };
  #set(changes: Partial<typeof this.state>) {
    this.#state = { ...this.#state, ...changes };
    this.#listeners.forEach(fn => fn());
  }
  get state() { return this.#state; }
  get dirty() {
    const { order } = this.#state;
    const before = this.#saved;
    return before !== order && (order.customerId !== before.customerId ||
      order.attachment?.name !== before.attachment?.name || order.attachment?.text !== before.attachment?.text ||
      order.lines.length !== before.lines.length || order.lines.some((line, i) => {
        const saved = before.lines[i];
        return line.id !== saved.id || line.price !== saved.price ||
          line.quantity !== saved.quantity || line.discount !== saved.discount;
      }));
  }
  get editable() { return this.catalog.role === 'author' && this.state.order.status === 'draft'; }
  /** The server hides drafts from approvers, so a returned order has no link for them. */
  get reopenable() {
    const { version, status } = this.state.order;
    return version > 0 && (this.catalog.role === 'author' || status !== 'draft');
  }
  get customer() { return this.catalog.customers.find(item => item.id === this.state.order.customerId)?.name; }
  get total() {
    const total = this.state.order.lines.reduce((sum, line) => sum + amount(line), 0);
    return Number.isSafeInteger(total) ? total : '—';
  }
  product(id: string) { return this.#products.get(id)?.name ?? id; }
  search(query: string) { return matches(this.catalog.items, query); }
  change(changes: Partial<Pick<Order, 'customerId' | 'lines' | 'attachment'>>) {
    if (!this.editable || this.state.busy || this.state.review) return;
    this.#set({ order: { ...this.state.order, ...changes }, error: '', notice: '' });
  }
  readonly #ids = new WeakMap<Line[], Set<string>>();
  contains(id: string) {
    const lines = this.state.order.lines;
    if (!this.#ids.has(lines)) this.#ids.set(lines, new Set(lines.map(line => line.id)));
    return this.#ids.get(lines)!.has(id);
  }
  add(item: Item) {
    const lines = this.state.order.lines;
    if (this.contains(item.id)) return;
    this.change({ lines: [...lines, { id: item.id, price: item.price, quantity: 1, discount: 0 }] });
  }
  edit(id: string, field: 'quantity' | 'discount', value: number) {
    this.change({ lines: this.state.order.lines.map(line => line.id === id ? { ...line, [field]: value } : line) });
  }
  remove(id: string) { this.change({ lines: this.state.order.lines.filter(line => line.id !== id) }); }
  review(next: boolean) {
    if (this.state.busy || !this.editable) return;
    const error = next ? issue(this.state.order, this.catalog) : '';
    this.#set({ error, review: next && !error, notice: '' });
  }
  async attach(file?: File) {
    if (!file || !this.editable || this.state.busy || this.state.review) return;
    this.#set({ busy: true, error: '', notice: '' });
    try {
      if (!/^[\w .-]{1,80}\.txt$/i.test(file.name) || file.size > 4096) throw new Error();
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (!text.trim() || text.includes('\0')) throw new Error();
      this.#set({ order: { ...this.state.order, attachment: { name: file.name, text } } });
    } catch { this.#set({ error: 'Chọn tệp .txt UTF-8 hợp lệ tối đa 4 KiB, tên đơn giản.' }); }
    finally { this.#set({ busy: false }); }
  }
  async send(command: Command) {
    const { order, busy, review } = this.state;
    const decision = command === 'approve' || command === 'reject';
    if (busy || (decision
      ? this.catalog.role !== 'approver' || order.status !== 'submitted'
      : !this.editable || (command === 'submit' && !review))) return;
    // An order that can no longer be approved must still be returnable.
    const error = command === 'reject' ? '' : issue(order, this.catalog);
    if (error) {
      this.#set({ error: decision ? 'Giá hoặc tồn kho đã đổi. Trả lại đơn để người lập sửa.' : error });
      return;
    }
    this.#set({ busy: true, error: '', notice: '' });
    try {
      const saved = await this.persist(order, command);
      const { status, notice } = results[command];
      if (saved.id !== order.id || saved.version !== order.version + 1 || saved.status !== status) throw new Error();
      this.#saved = saved;
      this.#set({ order: saved, review: command !== 'save', notice });
    } catch (e) {
      this.#set({ error: e instanceof OrderError ? e.message : 'Chưa xác nhận được kết quả. Thử lại cùng thao tác.' });
    } finally { this.#set({ busy: false }); }
  }
}
export class OrderError extends Error {}

export const validOrderId = (id: unknown): id is string => typeof id === 'string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);

export function readOrder(raw: unknown, id: string): Order {
  const row = raw as Order | null;
  if (!row || !validOrderId(id) || row.id !== id || !Number.isSafeInteger(row.version) || row.version < 1 ||
      !['draft', 'submitted', 'approved'].includes(row.status) || typeof row.customerId !== 'string' ||
      !Array.isArray(row.lines) || !row.lines.length || row.lines.length > 500 ||
      row.lines.some(item => typeof item?.id !== 'string' || !Number.isInteger(item.quantity) ||
        !Number.isInteger(item.price) || !Number.isInteger(item.discount)) ||
      (row.attachment !== null && (typeof row.attachment?.text !== 'string' || typeof row.attachment.name !== 'string'))) {
    throw new Error('Invalid order');
  }
  const { version, status, customerId, attachment } = row;
  return { id, version, status, customerId,
    lines: row.lines.map(({ id, price, quantity, discount }) => ({ id, price, quantity, discount })),
    attachment: attachment && { name: attachment.name, text: attachment.text } };
}

export function readCatalog(raw: unknown): Catalog {
  const data = raw as Catalog | null;
  if (!data || typeof data.scope !== 'string' || !/^[\w-]{1,100}$/.test(data.scope) ||
      !['author', 'approver'].includes(data.role) || !Array.isArray(data.items) ||
      !Array.isArray(data.customers) || !data.stock ||
      data.customers.some(c => typeof c?.id !== 'string' || typeof c.name !== 'string') ||
      data.items.some(row => !row || typeof row.id !== 'string' || typeof row.name !== 'string' ||
        !Number.isInteger(row.price) || !Number.isInteger(data.stock[row.id]))) throw new Error('Invalid catalog');
  return { role: data.role, scope: data.scope,
    customers: data.customers.map(({ id, name }) => ({ id, name })),
    items: data.items.map(({ id, name, price }) => ({ id, name, price })),
    hasMore: { customers: data.hasMore?.customers === true, items: data.hasMore?.items === true },
    stock: Object.fromEntries(data.items.map(item => [item.id, data.stock[item.id]])) };
}

export function persistOrder(scope: string): Persist {
  return async (order, command) => {
    if (!validOrderId(order.id)) throw new Error('Invalid ID');
    const { customerId, lines, attachment, version } = order;
    const response = await fetch('/api/sales/' + order.id, {
      method: 'PUT', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json', 'X-View-Scope': scope },
      body: JSON.stringify({ command, version,
        order: command === 'save' || command === 'submit' ? { customerId, lines, attachment } : undefined }),
    });
    if (response.status === 412) throw new OrderError('Đơn đã thay đổi. Sao chép nội dung trước khi mở lại.');
    if (response.status === 409) throw new OrderError('Kiểm tra lại phiên, trạng thái hoặc tồn kho.');
    if ([401, 403].includes(response.status)) throw new OrderError('Phiên hoặc quyền đã thay đổi.');
    if (response.status === 422) throw new OrderError('Kiểm tra giá, dòng hàng và tệp.');
    if (!response.ok) throw new Error('Unconfirmed');
    return readOrder(await response.json(), order.id);
  };
}
```

## Form và drawer

Dùng dialog gốc mở bằng showModal để quản lý focus và Escape. Chỉ đưa dòng mới vào đơn sau khi chọn. Giữ cùng editor khi chuyển bước. Gắn data-confirm-leave cho host bảo vệ thao tác điều hướng nội bộ khi draft khác dữ liệu đã lưu. Tệp mẫu là nội dung text được gửi cùng đơn, tối đa 4 KiB. Hiển thị dưới dạng văn bản. File lớn cần vùng tải riêng có xác thực, giới hạn, kiểm tra nội dung và thu hồi file tạm.

Trong nhóm tác vụ cuối mỗi bước, đặt nút chính ở cuối thứ tự Tab và ngoài cùng bên phải, kể cả khi xuống dòng. Lưu nháp đứng trước Kiểm tra đơn, Sửa đơn trước Gửi duyệt và Trả lại đơn trước Duyệt đơn.

<!-- example: src/modules/sales/order-form.tsx -->
```tsx
'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { OrderEditor, type Catalog, type Order, type Persist } from './order';

export function OrderForm({ catalog, initial, persist }: { catalog: Catalog; initial: Order; persist: Persist }) {
  const [editor] = useState(() => new OrderEditor(catalog, initial, persist));
  const { order, review, error, notice, busy } = useSyncExternalStore(editor.subscribe, editor.snapshot, editor.snapshot);
  const drawer = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState('');
  const dirty = editor.dirty;
  const canDecide = catalog.role === 'approver' && order.status === 'submitted';
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return <section aria-label="Đơn hàng">
    <h1>{review ? 'Kiểm tra đơn hàng' : 'Lập đơn hàng'}</h1>
    <form style={{ minWidth: 0 }} data-unsaved={dirty} data-confirm-leave={dirty} aria-busy={busy} onSubmit={event => event.preventDefault()}>
      <fieldset style={{ minWidth: 0 }} disabled={busy}>
        <legend>{review ? 'Bước 2 · Xác nhận' : 'Bước 1 · Nhập liệu'}</legend>
        {review ? <p>Khách hàng · {editor.customer}</p> : <>
          <label>Khách hàng <select value={order.customerId} onChange={e => editor.change({ customerId: e.target.value })}>
            <option value="">Chọn khách hàng</option>
            {catalog.customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
          {catalog.hasMore?.customers && <p>{`Đang hiện ${catalog.customers.length} khách hàng. Danh mục có thể còn khách hàng khác.`}</p>}
          <button type="button" onClick={() => drawer.current?.showModal()}>Thêm sản phẩm</button>
        </>}
        <div style={{ overflowX: 'auto' }}>
          <table>
            <caption>Dòng hàng</caption>
            <thead><tr>{['Sản phẩm', 'Đơn giá', 'Số lượng', 'Giảm %', ''].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{order.lines.map(row => <tr key={row.id}>
              <th scope="row">{editor.product(row.id)}</th><td>{row.price}</td>
              {(['quantity', 'discount'] as const).map(field => <td key={field}>
                {review ? row[field] : <input type="number" min={field === 'quantity' ? 1 : 0}
                  max={field === 'quantity' ? 10000 : 30} value={Number.isNaN(row[field]) ? '' : row[field]}
                  aria-label={(field === 'quantity' ? 'Số lượng ' : 'Giảm % ') + editor.product(row.id)}
                  onChange={e => editor.edit(row.id, field, e.target.valueAsNumber)} />}
              </td>)}
              <td>{!review && <button type="button" onClick={() => editor.remove(row.id)}>Xóa dòng</button>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p>Tổng cộng · {editor.total} VND</p>
        {!review && <label>Đính kèm <input type="file" style={{ maxWidth: '100%' }} accept=".txt" onChange={e => {
          void editor.attach(e.target.files?.[0]); e.target.value = '';
        }} /></label>}
        {order.attachment && <details><summary>{order.attachment.name}</summary>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{order.attachment.text}</pre>
          {!review && <button type="button" onClick={() => editor.change({ attachment: null })}>Xóa tệp</button>}
        </details>}
        {(editor.editable || canDecide) && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          {canDecide ? <>
            <button type="button" onClick={() => editor.send('reject')}>Trả lại đơn</button>
            <button type="button" onClick={() => editor.send('approve')}>Duyệt đơn</button>
          </> : review ? <>
            <button type="button" onClick={() => editor.review(false)}>Sửa đơn</button>
            <button type="button" onClick={() => editor.send('submit')}>Gửi duyệt</button>
          </> : <>
            <button type="button" onClick={() => editor.send('save')}>Lưu nháp</button>
            <button type="button" onClick={() => editor.review(true)}>Kiểm tra đơn</button>
          </>}
        </div>}
      </fieldset>
    </form>
    {error && <p role="alert">{error}</p>}
    <p role="status">{notice}</p>
    {editor.reopenable && <a href={'?order=' + order.id}>Mở đơn đã lưu</a>}
    <dialog ref={drawer} aria-label="Chọn sản phẩm" style={{ marginRight: 0, height: '100%' }}>
      <button onClick={() => drawer.current?.close()}>Đóng</button>
      <label>Tìm sản phẩm <input value={term} onChange={e => setTerm(e.target.value)} /></label>
      {catalog.hasMore?.items && <p>{`Chỉ tìm trong ${catalog.items.length} mặt hàng đang hiện. Danh mục có thể còn mặt hàng khác.`}</p>}
      <ul>{editor.search(term).map(item => <li key={item.id}>
        <button disabled={editor.contains(item.id)}
          onClick={() => { editor.add(item); drawer.current?.close(); }}>
          {item.name} · Còn {catalog.stock[item.id]}
        </button>
      </li>)}</ul>
    </dialog>
  </section>;
}
```

## Nghiệm thu

- [ ] Mở picker bằng bàn phím rồi Escape. Quay lại bước trước vẫn giữ chiết khấu và tệp.
- [ ] Kiểm tra rỗng, vượt tồn, sai giá, trùng dòng và đơn có 500 dòng.
- [ ] Danh mục bị cắt có thông báo tại ô khách hàng và ô tìm sản phẩm. API chưa trả `hasMore` vẫn đọc được.
- [ ] Đơn đã gửi mà giá đổi vẫn trả lại được. Người lập sửa và gửi lại từ liên kết cũ.
- [ ] Đang ghi thì khóa thao tác. Lỗi giữ draft, chỉ đánh dấu đã lưu sau đúng phản hồi.
