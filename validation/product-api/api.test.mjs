import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { productApi } from './api.mjs';

test('durable writes, replay, isolation, stale versions, session expiry and safe logs', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'product-test-'));
  const file = join(dir, 'products.sqlite');
  const logs = [];
  const a = randomUUID(), b = randomUUID(), read = randomUUID(), old = randomUUID();
  const key = randomUUID();
  let app, db, origin;
  async function start() {
    db = new DatabaseSync(file);
    const api = productApi(db, info => logs.push(info));
    app = createServer(api.handle);
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
    origin = 'http://127.0.0.1:' + app.address().port;
    return api;
  }
  async function close() {
    await new Promise(resolve => app.close(resolve));
    db.close();
  }
  const api = await start();
  t.after(async () => { await close(); rmSync(dir, { recursive: true, force: true }); });
  api.grant({ token: a, tenant: 'A', actor: 'user', write: true });
  api.grant({ token: b, tenant: 'B', actor: 'user', write: true });
  api.grant({ token: read, tenant: 'A', actor: 'viewer', write: false });
  api.grant({ token: old, tenant: 'A', actor: 'user', write: true, expires: Date.now() - 1 });
  const call = (token, path, method = 'GET', data, headers = {}) => fetch(origin + path, {
    method, headers: { Authorization: 'Bearer ' + token, ...headers }, body: JSON.stringify(data),
  });
  const create = (token, name) => call(token, '/products', 'POST', { name }, { 'Idempotency-Key': key });
  assert.equal((await call(old, '/session')).status, 401);
  assert.equal((await create(read, 'Blocked')).status, 403);
  const created = await create(a, 'First name');
  assert.equal(created.status, 201);
  const dto = await created.json();
  assert.equal(dto.id, '1');
  assert.equal((await call(b, '/products/1')).status, 404);
  const other = await create(b, 'Other name');
  assert.equal(other.status, 201);
  assert.equal((await other.json()).id, dto.id);
  await close();
  await start();
  const replay = await create(a, 'First name');
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), dto);
  assert.equal((await create(a, 'Changed name')).status, 409);
  const update = name => call(a, '/products/1', 'PUT', { name }, { 'If-Match': '"1"' });
  const attempts = await Promise.all([update('A-1'), update('A-2')]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 412]);
  assert.equal((await (await call(a, '/products/1')).json()).version, 2);
  assert.equal((await (await call(b, '/products/1')).json()).name, 'Other name');
  assert.equal((await call(read, '/products/1/stock', 'PUT', { quantity: 10 })).status, 403);
  assert.equal((await call(a, '/products/1', 'PUT', { name: 'missing' })).status, 428);
  assert.equal((await call(a, '/session', 'DELETE')).status, 204);
  assert.equal((await call(a, '/products/1')).status, 401);
  const op = logs.find(row => row.requestId === attempts.find(r => r.status === 412).headers.get('x-request-id'));
  assert.equal(op.route, '/products/:id');
  assert.equal(op.status, 412);
  assert.ok(op.durationMs >= 0);
  for (const secret of [a, b, read, old, key, 'First name', 'Other name', 'A-1']) {
    assert.equal(JSON.stringify(logs).includes(secret), false);
  }
});

test('paging keeps tenant totals, literal search and stable numeric ID order', async t => {
  const db = new DatabaseSync(':memory:');
  const api = productApi(db, () => {});
  const token = randomUUID();
  api.grant({ token, actor: 'reader', tenant: 'A', write: false });
  db.exec(`INSERT INTO products (tenant, id, name) VALUES
    ('A', 10, 'Ổi 100%'), ('A', 2, 'Ổi 100%'), ('A', 3, 'Ổi 100g'), ('B', 1, 'Ổi 100%')`);
  const server = createServer(api.handle);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  const search = (pageNumber, direction) =>
    fetch('http://127.0.0.1:' + server.address().port + '/products/search', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token },
      body: JSON.stringify({ pageNumber, pageSize: 1, orders: [{ field: 'name', direction }],
        filters: [{ field: 'name', operator: 'CONTAIN', data: 'ổi 100%' }] }),
    });
  for (const direction of ['ASC', 'DESC']) {
    for (const [index, id] of ['2', '10'].entries()) {
      assert.deepEqual(await (await search(index, direction)).json(), {
        items: [{ id, name: 'Ổi 100%' }], total: 2,
      });
    }
  }
  assert.equal((await search(0, 'UP')).status, 400);
});
