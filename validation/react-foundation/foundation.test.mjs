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
  for (const page of ['0', '-1', '2.5', '9999999', ['2', '3'], undefined]) {
    assert.equal(productQuery({ page }).pageNumber, 0);
  }
  assert.equal(productQuery({ sort: ['desc'] }).orders[0].direction, 'ASC');
});

test('service preserves paging and returns only the public projection', async () => {
  const query = { ...productQuery({}), filters: [{ field: 'active', data: false }], fields: ['id'] };
  const service = createProductService(async (path, init) => {
    assert.equal(path, '/products/search');
    assert.equal(init.method, 'POST');
    assert.deepEqual(JSON.parse(init.body), query);
    return Response.json({ items: [{ id: '1', name: 'Cam', cost: 50 }], total: 1 });
  });
  assert.deepEqual(await service.list(query), { items: [{ id: '1', name: 'Cam' }], total: 1 });
});

test('two independent transports keep request data separate', async () => {
  const scoped = name => createProductService(async () => Response.json({ id: '1', name }));
  const result = await Promise.all([scoped('A').detail('1'), scoped('B').detail('1')]);
  assert.deepEqual(result.map(p => p.name), ['A', 'B']);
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
    requests.push([path, init.method, JSON.parse(init.body)]);
    return Response.json({ id: '2', name: 'Cam' });
  });
  await assert.rejects(service.detail('invalid'), { status: 404 });
  await assert.rejects(service.save('2', ' '), { status: 400 });
  await service.save(null, '  Cam ');
  await service.save('2', 'Cam');
  assert.deepEqual(requests, [['/products', 'POST', { name: 'Cam' }], ['/products/2', 'PUT', { name: 'Cam' }]]);
});

test('initial HTML escapes field values and renders stock without a request', () => {
  const html = renderToStaticMarkup(createElement(ui.ProductForm, { initialName: '<A>', saveAction: async () => ({ error: '' }) }));
  assert.match(html, /value="&lt;A&gt;"/);
  assert.match(renderToStaticMarkup(createElement(ui.StockCheck, { endpoint: '/stock' })), /Kiểm tra tồn kho/);
});
