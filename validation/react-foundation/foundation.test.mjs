import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import product from './dist/modules/mdm/features/product/index.js';
import ui from './dist/modules/mdm/features/product/client.js';

const { productQuery, productId, productName, createProductService } = product;

test('URL → paging converts once and rejects invalid input', () => {
  assert.deepEqual(productQuery({ page: '2', sort: 'desc' }), {
    pageNumber: 1, pageSize: 2, orders: [{ field: 'name', direction: 'DESC' }],
  });
  for (const page of ['0', '-1', '2.5', '9007199254740992', ['2', '3'], undefined]) {
    assert.equal(productQuery({ page }).pageNumber, 0);
  }
  assert.equal(productQuery({ sort: ['desc'] }).orders[0].direction, 'ASC');
});

test('service preserves paging and returns only the public projection', async () => {
  const query = { ...productQuery({}), filters: [{ field: 'active', data: false }], fields: ['id'] };
  const service = createProductService(async (path, init) => {
    assert.equal(path, '/products/search');
    assert.equal(init.method, 'POST');
    assert.deepEqual(JSON.parse(init.body), { ...query, fields: ['id', 'name'] });
    assert.deepEqual(query.fields, ['id']);
    return Response.json({ items: [{ id: '1', name: 'Cam', cost: 50 }], total: 1 });
  });
  assert.deepEqual(await service.list(query), { items: [{ id: '1', name: 'Cam' }], total: 1 });
});

test('two independent transports keep request data separate', async () => {
  const scoped = name => createProductService(async () => Response.json({ id: '1', name }));
  const result = await Promise.all([scoped('A').detail('1'), scoped('B').detail('1')]);
  assert.deepEqual(result.map(p => p.name), ['A', 'B']);
  assert.equal(result[0].starred, false);
});

test('permission, invalid payload and empty list stay distinct', async () => {
  const stub = data => createProductService(async () => Response.json(data));
  const denied = createProductService(async () => new Response(null, { status: 403 }));
  await assert.rejects(denied.detail('1'), { status: 403 });
  await assert.rejects(stub({ id: '2', name: 'Cam' }).detail('1'), { status: 502 });
  await assert.rejects(stub({ items: [null], total: 1 }).list({}), { status: 502 });
  assert.deepEqual(await stub({ items: [], total: 0 }).list({}), { items: [], total: 0 });
});

test('validation precedes transport and save selects the right operation', async () => {
  assert.equal(productName(' '.repeat(5)), null);
  assert.equal(productName('A'.repeat(81)), null);
  assert.equal(productId('../'), false);
  const requests = [];
  const service = createProductService(async (path, init) => {
    if (init.method === 'PUT') assert.equal(init.headers.get('If-Match'), '"3"');
    else assert.match(init.headers.get('Idempotency-Key'), /^[a-f0-9-]{36}$/);
    requests.push([path, init.method, JSON.parse(init.body)]);
    return Response.json({ id: '2', name: 'Cam' });
  });
  await assert.rejects(service.detail('invalid'), { status: 404 });
  await assert.rejects(service.save({ id: '2', version: 3 }, ' '), { status: 400 });
  await service.save({ id: null, key: crypto.randomUUID() }, '  Cam ');
  await service.save({ id: '2', version: 3 }, 'Cam');
  assert.deepEqual(requests, [['/products', 'POST', { name: 'Cam' }], ['/products/2', 'PUT', { name: 'Cam' }]]);
});

test('initial HTML escapes field values and renders stock without a request', () => {
  const html = renderToStaticMarkup(createElement(ui.ProductForm, { draftKey: 'product:test', detailPath: '/product/', initialName: '<A>', saveAction: async () => ({ error: '' }) }));
  assert.match(html, /value="&lt;A&gt;"/);
  assert.match(renderToStaticMarkup(createElement(ui.StockCheck, { endpoint: '/stock', scope: 'demo' })), /Kiểm tra tồn kho/);
});

test('large valid pages, safe integer ceiling and edit version', async () => {
  assert.equal(productQuery({ page: '100000' }).pageNumber, 99999);
  assert.equal(productQuery({ page: '9007199254740991' }).pageNumber, 0);
  const service = createProductService(async () => Response.json({ id: '2', name: 'Cam' }));
  await assert.rejects(service.edit('2'), { status: 502 });
  await assert.rejects(service.save({ id: '2', version: 0 }, 'A'), { status: 400 });
});

test('filter permits one bounded value and ignores repeated URL values', () => {
  assert.deepEqual(productQuery({ q: '  Cam ' }).filters, [{ field: 'name', operator: 'CONTAIN', data: 'Cam' }]);
  assert.equal(productQuery({ q: ['a', 'b'] }).filters, undefined);
  assert.equal(productQuery({ q: 'x'.repeat(100) }).filters[0].data.length, 80);
  for (const n of [78, 79]) {
    const prefix = 'x'.repeat(n);
    const term = productQuery({ q: prefix + '🍐' }).filters[0].data;
    assert.equal(decodeURIComponent(encodeURIComponent(term)), n === 78 ? prefix + '🍐' : prefix);
  }
});

import sales from './dist/modules/sales/order.js';
import orderUI from './dist/modules/sales/order-form.js';

function orderFixture(n = 2) {
  const items = Array.from({ length: n }, (_, i) => ({ id: String(i + 1), name: 'SP ' + i, price: 13005 }));
  const catalog = { items, stock: Object.fromEntries(items.map(item => [item.id, 10])),
    customers: [{ id: 'one', name: 'An' }], role: 'author', scope: 'a' };
  const order = { ...sales.blankOrder('id'), customerId: 'one',
    lines: items.map(row => ({ id: row.id, price: row.price, quantity: 1, discount: 10 })) };
  return { catalog, order };
}

test('sales validates 500 lines, rounds per line and rejects duplicates and wrong prices', () => {
  const { catalog, order } = orderFixture(500);
  const editor = new sales.OrderEditor(catalog, order, async () => order);
  assert.equal(sales.issue(order, catalog), '');
  assert.equal(editor.total, 11705 * 500);
  const markup = renderToStaticMarkup(createElement(orderUI.OrderForm, { catalog, initial: order, persist: async () => order }));
  assert.equal((markup.match(/aria-label="Số lượng /g) ?? []).length, 500);
  const [first] = order.lines;
  for (const lines of [[], [first, first], [...order.lines, first], [{ ...first, price: 1 }],
    [{ ...first, quantity: 11 }], [{ ...first, discount: 31 }]]) {
    assert.ok(sales.issue({ ...order, lines }, catalog));
  }
});

test('a cut directory is announced where the user picks, and an older API stays readable', () => {
  const { catalog, order } = orderFixture();
  const render = data => renderToStaticMarkup(createElement(orderUI.OrderForm, { catalog: data, initial: order, persist: async () => order }));
  const read = hasMore => sales.readCatalog({ ...catalog, hasMore });
  assert.deepEqual(read(undefined).hasMore, { customers: false, items: false });
  assert.doesNotMatch(render(read(undefined)), /có thể còn/);
  const cut = render(read({ customers: true, items: true }));
  assert.match(cut, /Đang hiện 1 khách hàng\. Danh mục có thể còn khách hàng khác\./);
  assert.match(cut, /Chỉ tìm trong 2 mặt hàng đang hiện\. Danh mục có thể còn mặt hàng khác\./);
});

test('the editor preserves valid text across steps and ignores commands during a write', async () => {
  const { catalog, order } = orderFixture();
  const gate = Promise.withResolvers();
  let writes = 0;
  const editor = new sales.OrderEditor(catalog, order, () => { writes++; return gate.promise; });
  await editor.attach(new File(['x'.repeat(4097)], 'large.txt'));
  assert.ok(editor.state.error);
  await editor.attach(new File(['Ghi chú'], 'note.txt'));
  editor.review(true);
  editor.review(false);
  assert.equal(editor.state.order.attachment.text, 'Ghi chú');
  assert.ok(editor.dirty);
  const saving = editor.send('save');
  editor.remove('1');
  await editor.send('save');
  assert.equal(writes, 1);
  assert.equal(editor.state.order.lines.length, 2);
  gate.resolve({ ...order, version: 8 });
  await saving;
  assert.ok(editor.dirty);
  assert.ok(editor.state.error);
});
