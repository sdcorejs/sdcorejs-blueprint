import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import 'reflect-metadata';
import { PERMISSION_METADATA_KEY } from '@sdcorejs/nestjs/auth';
import { ProductController } from '../dist/modules/mdm/features/product/product.controller.js';
import { Identity } from '../dist/modules/identity/features/session/session.module.js';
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
  const rows = await api.db.query("SELECT code,name,price,version,quantity,created_at,updated_at FROM mdm_products JOIN inventory_stock USING(tenant,id) WHERE tenant='existing'");
  assert.deepEqual(rows, [{ code: 'AUTO-400', name: 'Ổi', price: 15000, version: 1, quantity: 17, created_at: null, updated_at: null }]);
  assert.deepEqual(await api.db.runMigrations(), []);
});

test('session groups expand into distinct API and UI permissions', async () => {
  const keys = ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'DELETE'];
  const methods = {
    list: 'LIST', search: 'LIST', count: 'LIST', read: 'DETAIL', create: 'CREATE',
    update: 'UPDATE', archive: 'DELETE', star: 'UPDATE', stock: 'DETAIL', events: 'DETAIL',
  };
  for (const [method, action] of Object.entries(methods)) {
    assert.deepEqual(Reflect.getMetadata(PERMISSION_METADATA_KEY, ProductController.prototype[method]), ['MDM_PRODUCT_A_' + action]);
  }
  for (const [read, write, count] of [[true, true, 5], [true, false, 2], [false, true, 0], [false, false, 0]]) {
    let actual;
    const identity = new Identity({ setIdentity: value => { actual = value.permissions; }, set() {} },
      { query: async () => [{ actor: 'reader', tenant: 'one', scope: 'view', read, write }] });
    await identity.authenticate({ headers: { authorization: 'Bearer fixture' }, get: () => undefined }, 'req');
    assert.deepEqual(actual, keys.slice(0, count).map(key => 'MDM_PRODUCT_A_' + key));
  }
  assert.deepEqual(await (await api.call(editor, '/permissions')).json(), keys.map(key => 'MDM_PRODUCT_C_' + key));
  for (const permission of ['MDM_PRODUCT_G_UPDATE', 'MDM_PRODUCT_A_UPDATE', 'MDM_PRODUCT_C_UPDATE']) {
    const response = await api.call('a-viewer', '/products/101', { name: 'Nho' }, {
      headers: { 'If-Match': '"1"', 'X-Permissions': permission },
    });
    assert.equal(response.status, 403);
  }
});

test('permissions are independent of Sales and bound to the current view', async () => {
  const r = await api.call('a-viewer', '/products/101', undefined, { headers: { 'X-Include-View': '1' } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-view-scope'), api.scopes['a-viewer']);
  assert.equal(r.headers.get('x-can-write'), '0');
  const viewer = await r.json();
  const writer = await (await api.call(editor, '/products/101')).json();
  for (const flag of ['canUpdate', 'canArchive', 'canStar']) {
    assert.equal(viewer[flag], false);
    assert.equal(writer[flag], flag !== 'canArchive');
  }
  const forged = { name: 'Nho', canUpdate: true };
  const headers = { 'If-Match': '"1"', 'X-Can-Write': '1', 'X-Permissions': 'MDM_PRODUCT_C_UPDATE' };
  assert.equal((await api.call('a-viewer', '/products/101', forged, { headers })).status, 403);
  assert.equal((await api.call(editor, '/products/101', forged, { headers })).status, 400);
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
  const removed = await archive(path, 2);
  assert.equal(removed.status, 204);
  assert.equal((await api.call(editor, path)).status, 404);
  assert.equal((await post(data, key)).status, 200);
  assert.equal((await api.call(editor, path)).status, 404);
  assert.equal((await archive('/products/101', 1)).status, 409);
  const changes = await api.db.query(`SELECT * FROM "action-history"
    WHERE "tenantCode"='a' AND "table"='mdm_products' AND "tableId"=$1 ORDER BY ("toData"->>'version')::int`, [first.id]);
  assert.deepEqual(changes.map(e => e.type), ['CREATE', 'UPDATE', 'SOFT_DELETE']);
  assert.deepEqual(changes.map(e => e.requestId),
    [pair.find(r => r.status === 201), saves.find(r => r.status === 200), removed].map(r => r.headers.get('x-request-id')));
  assert.deepEqual(changes.map(e => e.toData.version), [1, 2, 3]);
  assert.equal(changes[1].fromData.name, data.name);
  assert.equal(changes[1].toData.name, current.name);
  assert.ok(changes[0].toData.createdAt && changes[1].toData.updatedAt && changes[2].toData.deletedAt);
  for (const e of changes) {
    assert.ok(e.occurredAt && e.requestId);
    assert.equal(e.userId, 'editor');
    assert.equal(e.actorType, 'USER');
    assert.equal(e.toData.tenant, 'a');
    assert.equal(e.toData.price, '[REDACTED]');
  }
});

test('a rejected create names its cause and stores nothing', async () => {
  const data = { name: 'Khế', code: 'SP-409', status: 'active' };
  const key = randomUUID();
  const { id } = await (await post(data, key)).json();
  const rows = () => api.db.query("SELECT id,name,code FROM mdm_products WHERE tenant='a' ORDER BY id");
  const before = await rows();
  const rejected = async (response, code) => {
    assert.equal(response.status, 409);
    assert.equal((await response.json()).code, code);
    assert.deepEqual(await rows(), before);
  };
  const free = { ...data, code: 'SP-410' };
  const retry = randomUUID();
  await rejected(await post({ ...data, name: 'Khế chua' }, key), 'INTENT');
  await rejected(await post({ ...data, code: 'sp-409' }, retry), 'CODE');
  await rejected(await post({ ...data, code: 'auto-1' }, retry), 'CODE');
  await rejected(await api.call(editor, '/products', free, {
    method: 'POST', headers: { 'Idempotency-Key': retry, 'X-View-Scope': api.scopes['b-editor'] },
  }), 'STALE_VIEW');
  // An archived product is not listed but still holds its code.
  assert.equal((await archive('/products/' + id, 1)).status, 204);
  await rejected(await post(data, retry), 'CODE');
  // A rejected create does not use up its key.
  assert.equal((await post(free, retry)).status, 201);
});

test('a rejected update tells a changed session or code from a newer version', async () => {
  const data = { name: 'Bưởi', code: 'SP-412', status: 'active' };
  const path = '/products/' + (await (await post(data)).json()).id;
  assert.equal((await update(path, { name: 'Bưởi hồng' }, 1)).status, 200);
  const stale = version => api.call(editor, path, data, {
    headers: { 'If-Match': '"' + version + '"', 'X-View-Scope': api.scopes['b-editor'] },
  });
  const rejected = async (response, status, code) => {
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, code);
    const { name, version } = await (await api.call(editor, path)).json();
    assert.deepEqual({ name, version }, { name: 'Bưởi hồng', version: 2 });
  };
  await rejected(await stale(2), 409, 'STALE_VIEW');
  // The session is checked before the version.
  await rejected(await stale(1), 409, 'STALE_VIEW');
  await rejected(await update(path, { ...data, code: 'SP-413' }, 2), 409, 'CODE');
  await rejected(await update(path, data, 1), 412, 'REQUEST_REJECTED');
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

test('archive requires write access and zero stock, and rechecks stock at commit time', async () => {
  const { id } = await (await post({ name: 'Dâu tây' })).json();
  const path = '/products/' + id;
  const read = async actor => (await api.call(actor, path)).json();
  assert.equal((await read('a-viewer')).canArchive, false);
  assert.equal((await read(editor)).canArchive, true);
  await api.db.query("INSERT INTO inventory_stock VALUES ('a',$1,2)", [id]);
  assert.equal((await archive(path, 1)).status, 409);
  const current = await read(editor);
  assert.equal(current.canArchive, false);
  assert.equal(current.canUpdate, true);
  assert.equal(current.version, 1);
  assert.deepEqual(await api.db.query('SELECT type FROM "action-history" WHERE "tableId"=$1', [id]),
    [{ type: 'CREATE' }]);
});

test('Core scopes integer keys and audit to the verified tenant even for equal IDs', async () => {
  const path = '/products/101';
  const response = await api.call('b-editor', path, { name: 'Táo đỏ' }, {
    headers: { 'If-Match': '"1"', 'X-Tenant': 'a', 'X-Request-ID': 'untrusted' },
  });
  assert.equal(response.status, 200);
  const requestId = response.headers.get('x-request-id');
  assert.ok(requestId && requestId !== 'untrusted');
  const rows = await api.db.query('SELECT tenant,name,price,version FROM mdm_products WHERE id=101 ORDER BY tenant');
  assert.deepEqual(rows, [
    { tenant: 'a', name: 'Táo', price: 12000, version: 1 },
    { tenant: 'b', name: 'Táo đỏ', price: 12000, version: 2 },
  ]);
  const changes = await api.db.query(`SELECT "tenantCode","requestId","fromData","toData" FROM "action-history"
    WHERE "table"='mdm_products' AND "tableId"='101'`);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].tenantCode, 'b');
  assert.equal(changes[0].requestId, requestId);
  for (const row of [changes[0].fromData, changes[0].toData]) {
    assert.equal(row.tenant, 'b');
    assert.equal(row.price, '[REDACTED]');
  }
});

test('required audit and create receipt commit atomically and retry uses the original intent', async () => {
  const data = { name: 'Lê', code: 'AUDIT-RETRY' };
  const key = randomUUID();
  await api.db.query(`ALTER TABLE "action-history" ADD CONSTRAINT fail_write CHECK (type <> 'CREATE') NOT VALID`);
  try {
    const r = await post(data, key);
    assert.equal(r.status, 500);
    assert.deepEqual(await r.json(), { code: 'INTERNAL', requestId: r.headers.get('x-request-id') });
    assert.deepEqual(await api.db.query('SELECT id FROM mdm_products WHERE code=$1', [data.code]), []);
    assert.deepEqual(await api.db.query('SELECT intent FROM product_creates WHERE intent=$1', [key]), []);
  } finally {
    await api.db.query('ALTER TABLE "action-history" DROP CONSTRAINT fail_write');
  }
  await api.db.query(`ALTER TABLE product_creates ADD CONSTRAINT fail_receipt CHECK (false) NOT VALID`);
  try {
    const r = await post(data, key);
    assert.equal(r.status, 500);
    assert.deepEqual(await api.db.query('SELECT id FROM mdm_products WHERE code=$1', [data.code]), []);
    assert.deepEqual(await api.db.query('SELECT id FROM "action-history" WHERE "requestId"=$1', [r.headers.get('x-request-id')]), []);
  } finally {
    await api.db.query('ALTER TABLE product_creates DROP CONSTRAINT fail_receipt');
  }
  assert.equal((await post(data, key)).status, 201);
  assert.equal((await post(data, key)).status, 200);
  const events = await api.db.query(`SELECT type FROM "action-history" WHERE "toData"->>'code'=$1`, [data.code]);
  assert.deepEqual(events, [{ type: 'CREATE' }]);
});
