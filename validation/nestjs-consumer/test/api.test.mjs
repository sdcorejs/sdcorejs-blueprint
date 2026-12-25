import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { start, withFullPool } from './fixture.mjs';

let api;
before(async () => { api = await start(); });
after(async () => api?.shutdown());
beforeEach(async () => {
  await api.db.query('UPDATE inventory_stock SET quantity=CASE id WHEN 101 THEN 9 ELSE 6 END');
});

const author = 'a-author';
const reviewer = 'a-approver';
const path = () => '/sales/' + randomUUID();
const item = { id: '101', price: 12000, quantity: 2, discount: 10 };
const other = { id: '102', price: 20000, quantity: 3, discount: 0 };
const draft = { customerId: '1', lines: [item, other], attachment: { name: 'file.txt', text: 'Giao sáng' } };
const save = { command: 'save', version: 0, order: draft };
const submit = { ...save, command: 'submit' };
const approve = { version: 1, command: 'approve' };
const stock = async (token = author) => (await (await api.call(token, '/sales/directory')).json()).stock;
const status = async (expected, ...args) => {
  const r = await api.call(...args);
  assert.equal(r.status, expected, args[1] + ' HTTP ' + r.status);
  assert.match(r.headers.get('x-request-id'), /^[\da-f-]{36}$/);
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  return r;
};

test('migration is repeatable and Core keeps concurrent request identities separate', async () => {
  assert.deepEqual(await api.db.runMigrations(), []);
  await status(401, 'missing', '/session');
  await Promise.all(Array.from({ length: 20 }, async (_, i) => {
    const token = i % 2 ? author : 'b-approver';
    const r = await status(200, token, '/sales/directory', undefined, {
      headers: { 'X-Tenant': 'a', 'X-User-Id': 'spoofed', 'X-Roles': 'approver' },
    });
    const data = await r.json();
    assert.equal(data.customers[0].name, i % 2 ? 'An' : 'Bình');
    assert.equal(data.role, i % 2 ? 'author' : 'approver');
    assert.equal(data.scope, api.scopes[token]);
    assert.equal(data.tenant, undefined);
  }));
});

test('a product with no inventory row is listed with zero availability and cannot be submitted', async () => {
  const p = path();
  await api.db.query("INSERT INTO mdm_products(tenant,id,name,price,code) VALUES('a',103,'Cam',12000,'CAM')");
  try {
    const directory = await (await status(200, author, '/sales/directory')).json();
    assert.equal(directory.items.find(row => row.id === '103').name, 'Cam');
    assert.deepEqual(directory.stock, { 101: 9, 102: 6, 103: 0 });
    assert.deepEqual(await stock('b-author'), { 101: 9, 102: 6 });
    await status(409, author, p, { ...submit, order: { ...draft, lines: [{ ...item, id: '103' }] } });
    await status(404, author, p);
  } finally {
    await api.db.query("DELETE FROM mdm_products WHERE tenant='a' AND id=103");
  }
});

test('strict runtime DTO, current prices, content type, size and stale tab', async () => {
  const p = path();
  await status(400, author, '/sales/not-an-id');
  await status(409, author, p, save, { headers: { 'X-View-Scope': api.scopes[reviewer] } });
  await status(415, author, p, save, { headers: { 'Content-Type': 'text/plain' } });
  await status(413, author, p, { ...save, huge: 'x'.repeat(100000) });
  for (const bad of [
    { lines: [] }, { lines: [item, item] }, { lines: [{ ...item, quantity: '3' }] },
    { lines: [{ ...item, price: 1 }] }, { customerId: '7' }, { total: 1 },
    { attachment: { name: 'data.txt', text: 'á'.repeat(2050) } },
    { attachment: { name: 'x.bin', text: 'x' } }, { lines: [{ ...item, discount: 31 }] },
  ]) await status(422, author, p, { ...save, order: { ...draft, ...bad } });
  await status(422, author, p, { ...save, tenant: 'b' });
  await status(422, reviewer, p, { ...approve, order: draft });
  await status(404, author, p);
});

test('same UUID in different tenants, owner, role, self-approval and history visibility', async () => {
  const p = path();
  await status(200, author, p, save);
  for (const token of [reviewer, 'other', 'b-author']) {
    await status(404, token, p);
    await status(404, token, p + '/history');
  }
  await status(404, 'other', p, save);
  await status(200, 'b-author', p, { ...save, order: { ...draft, attachment: null } });
  await status(200, author, p, { ...submit, version: 1 });
  await status(403, author, p, { ...approve, version: 2 });
  await status(403, 'self', p, { ...approve, version: 2 });
  assert.equal((await (await status(200, 'b-author', p)).json()).attachment, null);
  assert.equal((await (await status(200, reviewer, p)).json()).attachment.text, 'Giao sáng');
  await status(404, 'b-approver', p + '/history');
});

test('lost response and concurrent approval never double count stock, audit or versions', async () => {
  const p = path();
  await Promise.all([status(200, author, p, save), status(200, author, p, save)]);
  await status(412, author, p, submit);
  await status(200, author, p, { ...submit, version: 1 });
  const req = { ...approve, version: 2 };
  const results = await Promise.all([status(200, reviewer, p, req), status(200, reviewer, p, req)]);
  const [saved, replay] = await Promise.all(results.map(result => result.json()));
  assert.deepEqual(saved, replay);
  assert.equal(saved.total, 81600);
  assert.equal(saved.version, 3);
  assert.equal(saved.status, 'approved');
  for (const key of ['tenant', 'actor', 'author', 'digest', 'scope']) assert(!(key in saved));
  await status(409, author, p, { ...save, version: 3 });
  await status(409, reviewer, p, { ...approve, version: 3 });
  assert.deepEqual(await stock(), { 101: 7, 102: 3 });
  assert.deepEqual(await stock('b-author'), { 101: 9, 102: 6 });
  const history = await (await status(200, reviewer, p + '/history')).json();
  assert.deepEqual(history.map(e => e.action), ['save', 'submit', 'approve']);
  assert.deepEqual(Object.keys(history[2]).sort(), ['action', 'occurredAt', 'version']);
  const events = await api.db.query("SELECT * FROM sales_events WHERE order_id=$1 AND action='approve'", [saved.id]);
  assert.equal(events.length, 1);
  assert(results.some(r => r.headers.get('x-request-id') === events[0].request_id));
  assert(api.logs.some(entry => entry.requestId === events[0].request_id && entry.status === 200));
  for (const value of [saved.id, api.scopes[reviewer], 'Giao sáng', reviewer]) assert(!JSON.stringify(api.logs).includes(value));
});

test('changed price and shortage on line two roll back stock, order and audit', async () => {
  const p = path();
  await status(200, author, p, submit);
  await api.db.query("UPDATE mdm_products SET price=20100 WHERE id=102 AND tenant='a'");
  try { await status(422, reviewer, p, approve); }
  finally { await api.db.query("UPDATE mdm_products SET price=20000 WHERE id=102 AND tenant='a'"); }
  await api.db.query("UPDATE inventory_stock SET quantity=1 WHERE id=102 AND tenant='a'");
  await status(409, reviewer, p, approve);
  assert.deepEqual(await stock(), { 101: 9, 102: 1 });
  assert.equal((await (await status(200, author, p)).json()).status, 'submitted');
  assert.equal((await (await status(200, author, p + '/history')).json()).length, 1);
});

test('an order blocked by a new price is returned, corrected and approved', async () => {
  const p = path();
  const reject = { version: 1, command: 'reject' };
  await status(200, author, p, submit);
  await api.db.query("UPDATE mdm_products SET price=20100 WHERE id=102 AND tenant='a'");
  try {
    await status(422, reviewer, p, approve);
    await status(409, author, p, { ...save, version: 1 });
    for (const token of [author, 'self']) await status(403, token, p, reject);
    await status(422, reviewer, p, { ...reject, order: draft });
    const replies = [];
    for (let i = 0; i < 2; i++) replies.push(await (await status(200, reviewer, p, reject)).json());
    assert.deepEqual(replies[1], replies[0]);
    assert.deepEqual([replies[0].status, replies[0].version, replies[0].total], ['draft', 2, 81600]);
    assert.deepEqual(await stock(), { 101: 9, 102: 6 });
    await status(404, reviewer, p);
    await status(404, reviewer, p, { ...reject, version: 2 });
    await status(422, author, p, { ...submit, version: 2 });
    const fixed = { ...draft, lines: [item, { ...other, price: 20100 }] };
    await status(200, author, p, { command: 'submit', version: 2, order: fixed });
    await status(200, reviewer, p, { ...approve, version: 3 });
    await status(409, reviewer, p, { ...reject, version: 4 });
  } finally { await api.db.query("UPDATE mdm_products SET price=20000 WHERE id=102 AND tenant='a'"); }
  assert.deepEqual(await stock(), { 101: 7, 102: 3 });
  const history = await (await status(200, author, p + '/history')).json();
  assert.deepEqual(history.map(e => e.action), ['submit', 'reject', 'submit', 'approve']);
  const events = await api.db.query('SELECT version FROM approval_outbox WHERE order_id=$1', [p.slice(7)]);
  assert.deepEqual(events, [{ version: 4 }]);
});

async function hold(sql, params) {
  const runner = api.db.createQueryRunner();
  await runner.startTransaction();
  await runner.query(sql, params);
  return async () => { await runner.rollbackTransaction(); await runner.release(); };
}

const logged = r => api.logs.find(entry => entry.requestId === r.headers.get('x-request-id')).error;
async function isBusy(r) {
  assert.equal(r.headers.get('retry-after'), '3');
  assert.deepEqual(await r.json(), { code: 'BUSY', requestId: r.headers.get('x-request-id') });
}

test('a stock lock timeout answers 503 with nothing written and the same command then succeeds', async () => {
  const p = path();
  await status(200, author, p, submit);
  const release = await hold("SELECT 1 FROM inventory_stock WHERE tenant='a' AND id=101 FOR UPDATE");
  try {
    const r = await status(503, reviewer, p, approve);
    await isBusy(r);
    assert.equal(logged(r).code, '55P03');
  } finally { await release(); }
  assert.equal((await (await status(200, author, p)).json()).version, 1);
  assert.deepEqual(await stock(), { 101: 9, 102: 6 });
  await status(200, reviewer, p, approve);
  assert.deepEqual(await stock(), { 101: 7, 102: 3 });
});

test('an exhausted pool answers 503 for reads and writes, and a write leaves no order', async () => {
  const p = path();
  const replies = await withFullPool(api.db, () =>
    Promise.all([status(503, author, '/sales/directory'), status(503, author, p, save)]));
  for (const r of replies) {
    await isBusy(r);
    assert(logged(r).at.length > 0);
  }
  await status(404, author, p);
  await status(200, author, p, save);
});

test('the directory says when it is cut and keeps every row of the opened order', async () => {
  const p = path();
  const whole = await (await status(200, author, '/sales/directory')).json();
  assert.deepEqual(whole.hasMore, { customers: false, items: false });
  await api.db.query(`INSERT INTO mdm_products(tenant,id,name,price,code)
    SELECT 'a', n, 'Hàng ' || n, 1000, 'H' || n FROM generate_series(1001,1600) n`);
  await api.db.query("INSERT INTO mdm_customers SELECT 'a', n, 'Khách ' || n FROM generate_series(1001,1600) n");
  await api.db.query("INSERT INTO inventory_stock VALUES('a',1600,5)");
  try {
    const order = { customerId: '1600', attachment: null,
      lines: [item, { id: '1600', price: 1000, quantity: 2, discount: 0 }, { id: '1599', price: 1000, quantity: 1, discount: 0 }] };
    await status(200, author, p, { ...save, order });
    const cut = await (await status(200, author, '/sales/directory')).json();
    assert.deepEqual(cut.hasMore, { customers: true, items: true });
    assert.deepEqual([cut.customers.length, cut.items.length], [500, 500]);
    assert(!cut.items.some(row => row.id === '1600'));
    const opened = await (await status(200, author, '/sales/directory?order=' + p.slice(7))).json();
    assert.deepEqual(opened.hasMore, cut.hasMore);
    assert.deepEqual(opened.customers.slice(500), [{ id: '1600', name: 'Khách 1600' }]);
    assert.deepEqual(opened.items.slice(500), [
      { id: '1599', name: 'Hàng 1599', price: 1000 }, { id: '1600', name: 'Hàng 1600', price: 1000 },
    ]);
    assert.deepEqual([opened.stock['1600'], opened.stock['1599']], [5, 0]);
    assert.equal(new Set(opened.items.map(row => row.id)).size, 502);
    await api.db.query("UPDATE mdm_products SET status='inactive' WHERE tenant='a' AND id=1600");
    const stopped = await (await status(200, author, '/sales/directory?order=' + p.slice(7))).json();
    assert.deepEqual(stopped.items.slice(500).map(row => row.id), ['1599']);
    for (const token of ['other', reviewer, 'b-author']) await status(404, token, '/sales/directory?order=' + p.slice(7));
    for (const query of ['order=1', 'order=' + p.slice(7) + '&order=' + p.slice(7)]) await status(400, author, '/sales/directory?' + query);
  } finally {
    await api.db.query('DELETE FROM sales_events WHERE order_id=$1', [p.slice(7)]);
    await api.db.query('DELETE FROM sales_orders WHERE id=$1', [p.slice(7)]);
    await api.db.query("DELETE FROM inventory_stock WHERE tenant='a' AND id>1000");
    await api.db.query("DELETE FROM mdm_products WHERE tenant='a' AND id>1000");
    await api.db.query("DELETE FROM mdm_customers WHERE tenant='a' AND id>1000");
  }
});

test('approve and reject on the same version have exactly one winner', async () => {
  const p = path();
  await status(200, author, p, submit);
  const results = await Promise.all([approve, { version: 1, command: 'reject' }].map(data => api.call(reviewer, p, data)));
  const [first, second] = results.map(r => r.status).sort();
  assert.equal(first, 200);
  assert([404, 412].includes(second));
  const saved = await (await status(200, author, p)).json();
  assert.equal(saved.version, 2);
  assert.deepEqual(await stock(), saved.status === 'approved' ? { 101: 7, 102: 3 } : { 101: 9, 102: 6 });
});

test('two different orders compete for the same stock with reverse input order', async () => {
  const paths = [path(), path()];
  const lines = [{ ...item, quantity: 6 }, other];
  await Promise.all(paths.map((p, i) => status(200, author, p, {
    ...submit, order: { ...draft, lines: i ? lines.toReversed() : lines },
  })));
  const results = await Promise.all(paths.map(p => api.call(reviewer, p, approve)));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.deepEqual(await stock(), { 101: 3, 102: 3 });
});

test('revocation while waiting for the order lock prevents a late write', async () => {
  const p = path();
  await api.grant('closing', 'a', 'writer', 'author');
  const runner = api.db.createQueryRunner();
  await runner.startTransaction();
  let response;
  try {
    await runner.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [JSON.stringify(['a', p.slice(7)])]);
    response = api.call('closing', p, save);
    const start = Date.now();
    while (!(await api.db.query("SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted")).length) {
      assert(Date.now() - start < 2000, 'write did not reach lock');
      await wait(10);
    }
    await status(204, 'closing', '/session', undefined, { method: 'DELETE' });
  } finally {
    await runner.rollbackTransaction();
    await runner.release();
  }
  assert.equal((await response).status, 401);
  await status(401, 'closing', '/session');
  await status(404, author, p);
});

test('an audit failure rolls back stock and returns only a safe reference', async () => {
  const p = path();
  await status(200, author, p, submit);
  await api.db.query("ALTER TABLE sales_events ADD CONSTRAINT simulate_outage CHECK(action <> 'approve') NOT VALID");
  try {
    const r = await status(500, reviewer, p, approve);
    const requestId = r.headers.get('x-request-id');
    assert.deepEqual(await r.json(), { code: 'INTERNAL', requestId });
    const entry = api.logs.find(row => row.requestId === requestId);
    const { at, ...cause } = entry.error;
    assert.deepEqual(cause, {
      name: 'QueryFailedError', code: '23514', table: 'sales_events', constraint: 'simulate_outage',
    });
    assert(at.length > 0 && at.every(line => /^at .+:\d+:\d+\)?$/.test(line)));
    assert.equal(entry.route, '/sales/:id');
    for (const value of [p.slice(7), 'Giao sáng', reviewer]) assert(!JSON.stringify(entry).includes(value));
    assert.equal((await (await status(200, author, p)).json()).version, 1);
    assert.deepEqual(await stock(), { 101: 9, 102: 6 });
  } finally {
    await api.db.query('ALTER TABLE sales_events DROP CONSTRAINT simulate_outage');
  }
  await status(200, reviewer, p, approve);
  assert.deepEqual(await stock(), { 101: 7, 102: 3 });
});
