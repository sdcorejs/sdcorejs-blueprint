import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { productApi } from './api.mjs';
import { seedSales } from './sales.fixture.mjs';

test('Sales author, tenant, replay, versions, stock rollback and audit', async t => {
  const db = new DatabaseSync(':memory:');
  const logs = [];
  const api = productApi(db, event => logs.push(event));
  seedSales(api, db);
  api.grant({ token: 'own', tenant: 'a', actor: 'maker', write: false, salesRole: 'approver' });
  api.grant({ token: 'other', tenant: 'a', actor: 'other', write: false, salesRole: 'author' });
  api.grant({ token: 'product', tenant: 'a', actor: 'maker', write: true });
  const server = createServer(api.handle);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  const id = randomUUID();
  const author = 'a-author';
  const approver = 'a-approver';
  const call = (token, path, data, scope) => fetch('http://127.0.0.1:' + server.address().port + '/sales/' + path, {
    headers: { Authorization: 'Bearer ' + token, ...scope && { 'X-View-Scope': scope } },
    method: data ? 'PUT' : 'GET', body: JSON.stringify(data),
  });
  const lines = [{ id: '101', price: 12000, quantity: 2, discount: 10 }, { id: '102', price: 20000, quantity: 3, discount: 0 }];
  const order = { customerId: '1', lines, attachment: { name: 'private.txt', text: 'Ghi chú riêng' } };
  const save = { version: 0, command: 'save', order };
  const submit = { version: 1, command: 'submit', order };
  const approve = { version: 2, command: 'approve' };
  const catalog = async token => (await call(token, 'directory')).json();
  const { scope } = await catalog(author);
  const checker = (await catalog(approver)).scope;
  assert.equal((await call('product', 'directory')).status, 403);
  assert.equal((await call(author, id, save, checker)).status, 409);
  for (const invalid of [{ lines: [] }, { lines: [...lines, lines[0]] },
    { lines: [{ ...lines[0], price: 1 }] }, { lines: [{ ...lines[0], quantity: -1 }] },
    { attachment: { name: 'note.txt', text: 'a'.repeat(4097) } }, { attachment: { name: 'note.zip', text: 'x' } }]) {
    assert.equal((await call(author, id, { ...save, order: { ...order, ...invalid } }, scope)).status, 422);
  }
  const first = await call(author, id, save, scope);
  assert.equal(first.status, 200);
  assert.equal((await first.json()).total, 81600);
  assert.equal((await call(author, id, save, scope)).status, 200);
  assert.equal((await call(author, id, { ...save, order: { ...order, attachment: null } }, scope)).status, 412);
  for (const token of ['b-author', 'other', approver]) assert.equal((await call(token, id)).status, 404);
  assert.equal((await call(author, id, submit, scope)).status, 200);
  assert.equal((await call('b-approver', id)).status, 404);
  assert.equal((await call(author, id, approve, scope)).status, 403);
  assert.equal((await call('own', id, approve, (await catalog('own')).scope)).status, 403);
  db.exec("UPDATE products SET quantity=1 WHERE tenant='a' AND id=102");
  assert.equal((await call(approver, id, approve, checker)).status, 409);
  assert.deepEqual((await catalog(author)).stock, { 101: 9, 102: 1 });
  assert.equal((await (await call(author, id)).json()).status, 'submitted');
  db.exec("UPDATE products SET quantity=6 WHERE tenant='a' AND id=102");
  const success = await call(approver, id, approve, checker);
  assert.equal(success.status, 200);
  assert.equal((await call(approver, id, approve, checker)).status, 200);
  assert.deepEqual((await catalog(author)).stock, { 101: 7, 102: 3 });
  assert.deepEqual((await catalog('b-author')).stock, { 101: 9, 102: 6 });
  const history = await (await call(author, id + '/history')).json();
  assert.deepEqual(history.map(event => event.action), ['save', 'submit', 'approve']);
  const requestId = success.headers.get('x-request-id');
  const event = db.prepare('SELECT * FROM sales_events WHERE requestId=?').get(requestId);
  assert.equal(event.actor, 'checker');
  assert.equal(event.orderId, id);
  assert.ok(logs.some(row => row.requestId === requestId && row.route === '/sales/:id' && row.status === 200));
  for (const secret of [id, scope, author, 'private.txt', 'Ghi chú riêng']) assert.ok(!JSON.stringify(logs).includes(secret));

  // A directory longer than its limit says so and keeps the rows of the opened order.
  const wide = randomUUID();
  const directory = async (token, path = 'directory') => (await call(token, path)).json();
  assert.deepEqual((await directory(author)).hasMore, { customers: false, items: false });
  for (let n = 1001; n <= 1600; n++) {
    db.prepare("INSERT INTO products(tenant,id,name,quantity) VALUES('a',?,?,5)").run(n, 'Hàng ' + n);
    db.prepare("INSERT INTO prices VALUES('a',?,1000)").run(n);
    db.prepare("INSERT INTO customers VALUES('a',?,?)").run(String(n), 'Khách ' + n);
  }
  const outside = { customerId: '999999', attachment: null, lines: [{ id: '1600', price: 1000, quantity: 1, discount: 0 }] };
  db.prepare("INSERT INTO customers VALUES('a','999999','Khách cuối')").run();
  assert.equal((await call(author, wide, { version: 0, command: 'submit', order: outside }, scope)).status, 200);
  const cut = await directory(approver);
  assert.deepEqual([cut.hasMore, cut.items.length, cut.customers.length], [{ customers: true, items: true }, 500, 500]);
  const opened = await directory(approver, 'directory?order=' + wide);
  assert.deepEqual(opened.items.slice(500), [{ id: '1600', name: 'Hàng 1600', price: 1000 }]);
  assert.deepEqual(opened.customers.slice(500), [{ id: '999999', name: 'Khách cuối' }]);
  assert.equal(opened.stock['1600'], 5);
  assert.equal((await call('b-approver', 'directory?order=' + wide)).status, 404);
  assert.equal((await call(author, 'directory?order=1')).status, 400);
  assert.equal((await call(approver, wide, { version: 1, command: 'approve' }, checker)).status, 200);
  assert.ok(!JSON.stringify(logs).includes(wide));
  db.exec("DELETE FROM products WHERE tenant='a' AND id>1000; DELETE FROM customers WHERE tenant='a' AND id<>'1'");

  // A price change blocks approval. Returning the order is the way out.
  const next = randomUUID();
  assert.equal((await call(author, next, { ...submit, version: 0 }, scope)).status, 200);
  db.exec("UPDATE prices SET price=20100 WHERE tenant='a' AND id=102");
  assert.equal((await call(approver, next, { ...approve, version: 1 }, checker)).status, 422);
  assert.equal((await call(author, next, submit, scope)).status, 409);
  const reject = { version: 1, command: 'reject' };
  assert.equal((await call(author, next, reject, scope)).status, 403);
  for (let i = 0; i < 2; i++) {
    const returned = await call(approver, next, reject, checker);
    assert.equal(returned.status, 200);
    const { status, version, total } = await returned.json();
    assert.deepEqual({ status, version, total }, { status: 'draft', version: 2, total: 81600 });
  }
  assert.equal((await call(approver, next)).status, 404);
  const fixed = { ...order, lines: [lines[0], { ...lines[1], price: 20100, quantity: 1 }] };
  assert.equal((await call(author, next, { version: 2, command: 'submit', order: fixed }, scope)).status, 200);
  assert.equal((await call(approver, next, { ...approve, version: 3 }, checker)).status, 200);
});
