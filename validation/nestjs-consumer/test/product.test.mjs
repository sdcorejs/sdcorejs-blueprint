import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { start } from './fixture.mjs';

let api;
before(async () => { api = await start(0, { legacy: true }); });
after(async () => api?.shutdown());
const editor = 'a-editor';
const post = (body, key = randomUUID(), actor = editor) =>
  api.call(actor, '/products', body, { method: 'POST', headers: { 'Idempotency-Key': key } });
const update = (path, data, version, actor = editor) =>
  api.call(actor, path, data, { headers: { 'If-Match': '"' + version + '"' } });
const archive = (path, version) => api.call(editor, path, undefined, {
  method: 'DELETE', headers: { 'If-Match': '"' + version + '"', 'X-View-Scope': api.scopes[editor] },
});

test('upgrade preserves old prices and stock, assigns codes and supports repeated migration', async () => {
  const rows = await api.db.query("SELECT code,name,price,version,quantity FROM mdm_products JOIN inventory_stock USING(tenant,id) WHERE tenant='existing'");
  assert.deepEqual(rows, [{ code: 'AUTO-400', name: 'Ổi', price: 15000, version: 1, quantity: 17 }]);
  assert.deepEqual(await api.db.runMigrations(), []);
});

test('permissions are independent of Sales and bound to the current view', async () => {
  const r = await api.call('a-viewer', '/products/101', undefined, { headers: { 'X-Include-View': '1' } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-view-scope'), api.scopes['a-viewer']);
  assert.equal(r.headers.get('x-can-write'), '0');
  assert.equal((await r.json()).canArchive, false);
  assert.equal((await api.call(editor, '/sales/directory')).status, 403);
  assert.equal((await api.call('a-author', '/products')).status, 403);
  assert.equal((await api.call('a-approver', '/products/101')).status, 403);
  assert.equal((await post({ name: 'Nho' }, randomUUID(), 'a-viewer')).status, 403);
  assert.equal((await update('/products/101', { name: 'Nho' }, 1, 'a-viewer')).status, 403);
  assert.equal((await api.call(editor, '/products/101', { name: 'Nho' }, {
    headers: { 'X-View-Scope': api.scopes['b-editor'], 'If-Match': '"1"' },
  })).status, 409);
  assert.equal((await api.call(editor, '/products/101', undefined, {
    method: 'DELETE', headers: { 'If-Match': '"1"' },
  })).status, 409);
  assert.deepEqual(await (await api.call('a-viewer', '/permissions')).json(), ['MDM_PRODUCT_C_LIST', 'MDM_PRODUCT_C_DETAIL']);
});

test('two creates share one intent, conflicts do not leak across tenants or recreate archived rows', async () => {
  const data = { name: 'Mơ', code: 'SP-77', status: 'inactive' };
  const key = randomUUID();
  const pair = await Promise.all([post(data, key), post(data, key)]);
  assert.deepEqual(pair.map(r => r.status).sort(), [200, 201]);
  const [first, again] = await Promise.all(pair.map(r => r.json()));
  assert.deepEqual(again, first);
  assert.deepEqual(first, { ...data, id: first.id, version: 1 });
  assert.equal((await post({ ...data, name: 'Khác' }, key)).status, 409);
  assert.equal((await post({ ...data, code: 'sp-77' })).status, 409);
  assert.equal((await post(data, key, 'b-editor')).status, 201);
  const path = '/products/' + first.id;
  assert.equal((await api.call('b-editor', path)).status, 404);
  assert.equal((await update(path, { ...data, code: 'OTHER' }, 1)).status, 409);
  assert.equal((await api.call(editor, path, data)).status, 428);
  const saves = await Promise.all(['Vải', 'Chanh'].map(name => update(path, { name }, 1)));
  assert.deepEqual(saves.map(r => r.status).sort(), [200, 412]);
  const current = await (await api.call(editor, path)).json();
  assert.equal(current.version, 2);
  assert.equal(current.status, 'inactive');
  assert.equal(current.code, 'SP-77');
  assert.equal((await archive(path, 1)).status, 412);
  assert.equal((await archive(path, 2)).status, 204);
  assert.equal((await api.call(editor, path)).status, 404);
  assert.equal((await post(data, key)).status, 200);
  assert.equal((await api.call(editor, path)).status, 404);
  assert.equal((await archive('/products/101', 1)).status, 409);
});

test('both paging formats use the same safe filters, stable order and projection', async () => {
  await post({ name: 'Vải 100%', code: 'AA-1' });
  await post({ name: 'Vải 100%', code: 'AA-2' });
  const query = { pageSize: 1, pageNumber: 1, fields: ['id','name','code','status'],
    filters: [{ operator: 'OR', data: ['code', 'name'].map(field => ({ operator: 'CONTAIN', field, data: 'vải 100%' })) }],
    orders: [{ field: 'code', direction: 'DESC' }] };
  const get = '/products?' + new URLSearchParams(Object.entries(query).map(([k,v]) => [k, JSON.stringify(v)]));
  const search = async data => api.call(editor, '/products/search', data, { method: 'POST' });
  const rows = await (await search(query)).json();
  assert.deepEqual(await (await api.call(editor, get)).json(), rows);
  assert.equal(rows.items.length, 1);
  assert.equal(rows.items[0].code, 'AA-1');
  assert.equal(rows.total, 2);
  assert.deepEqual(Object.keys(rows.items[0]).sort(), ['code','id','name','status']);
  assert.deepEqual(await (await api.call(editor, '/products/count', query, { method: 'POST' })).json(), { total: 2 });
  for (const bad of [{ orders: [{ field: 'tenant', direction: 'DESC' }] }, { fields: ['tenant'] },
    { pageNumber: -1 }, { pageSize: 101 }, { filters: [{ operator: 'OR', data: [] }] }, { actor: 'other' }]) {
    assert.equal((await search(bad)).status, 400);
  }
  for (const bad of ['filters=abc', 'orders=%7B', 'pageNumber=0&pageNumber=1']) {
    assert.equal((await api.call(editor, '/products?' + bad)).status, 400);
  }
  for (const bad of [{ name: '  ' }, { name: 'Nho', tenant: 'b' }, { name: 'Cam', price: 1 }, { name: 'X'.repeat(81) }]) {
    assert.equal((await post(bad)).status, 400);
  }
});

test('favorites belong to an actor, retired products leave Sales, unpriced ones are never sold', async () => {
  const path = '/products/102';
  await api.grant('colleague', 'a', 'other', null, true, true);
  assert.equal((await api.call(editor, path + '/star', { starred: true })).status, 200);
  assert.equal((await (await api.call(editor, path)).json()).starred, true);
  for (const token of ['colleague', 'b-editor']) assert.equal((await (await api.call(token, path)).json()).starred, false);
  assert.equal((await update(path, { name: 'Bưởi', status: 'inactive' }, 1)).status, 200);
  const created = await (await post({ name: 'Chưa có giá' })).json();
  assert.deepEqual(await (await api.call(editor, '/products/' + created.id + '/stock')).json(), { quantity: 0 });
  const list = await (await api.call('a-author', '/sales/directory')).json();
  assert.deepEqual(list.items.map(row => row.id), ['101']);
  const body = { command: 'save', version: 0, order: {
    customerId: '1', attachment: null, lines: [{ id: '102', price: 20000, quantity: 1, discount: 0 }],
  } };
  assert.equal((await api.call('a-author', '/sales/' + randomUUID(), body)).status, 422);
  assert.deepEqual((await (await api.call('b-author', '/sales/directory')).json()).items.map(row => row.id), ['101', '102']);
});
