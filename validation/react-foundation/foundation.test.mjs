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
