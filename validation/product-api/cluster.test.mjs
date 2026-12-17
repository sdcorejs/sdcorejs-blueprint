import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fork } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { productApi } from './api.mjs';
import { seedSales } from './sales.fixture.mjs';

test('two API processes share approvals, snapshots and session revocation', { timeout: 30000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'blueprint-cluster-'));
  const file = join(dir, 'test.sqlite');
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL');
  const api = productApi(db);
  seedSales(api, db);
  const children = new Set();
  async function stop(child) {
    if (child.exitCode !== null || child.signalCode) return;
    const exit = once(child, 'exit');
    child.kill('SIGTERM');
    await exit;
    children.delete(child);
  }
  t.after(async () => {
    await Promise.all([...children].map(stop));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  async function instance() {
    const child = fork(new URL('./server.mjs', import.meta.url), [], {
      env: { ...process.env, PRODUCT_PORT: '0', PRODUCT_DB: file }, silent: true,
    });
    children.add(child);
    child.stdout.resume();
    child.stderr.pipe(process.stderr, { end: false });
    const [{ port }] = await once(child, 'message', { signal: AbortSignal.timeout(6000) });
    return { child, origin: 'http://127.0.0.1:' + port };
  }
  const a = await instance();
  const b = await instance();
  const call = (node, token, path, data, scope, method = data ? 'PUT' : 'GET') => fetch(node.origin + path, {
    signal: AbortSignal.timeout(9000), method, headers: {
      Authorization: 'Bearer ' + token, ...scope && { 'X-View-Scope': scope },
    }, body: data && JSON.stringify(data),
  });
  const author = 'a-author', checker = 'a-approver';
  const scope = async token => (await (await call(a, token, '/session')).json()).scope;
  const makerScope = await scope(author);
  const checkerScope = await scope(checker);
  const paths = ['/sales/' + randomUUID(), '/sales/' + randomUUID()];
  const order = { customerId: '1', attachment: null, lines: [{ id: '101', price: 12000, quantity: 6, discount: 0 }] };
  for (const path of paths) {
    assert.equal((await call(a, author, path, { version: 0, command: 'submit', order }, makerScope)).status, 200);
  }
  const stream = await call(a, author, '/products/101/events');
  const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader();
  assert.match((await reader.read()).value, /"quantity":9/);
  const approve = { version: 1, command: 'approve' };
  const race = await Promise.all(paths.map((path, i) => call(i ? b : a, checker, path, approve, checkerScope)));
  assert.deepEqual(race.map(response => response.status).sort(), [200, 409]);
  const winner = paths[race.findIndex(response => response.ok)];
  assert.match((await reader.read()).value, /"quantity":3/);
  // Force the second process to be the writer, including when it lost the first race.
  const extra = '/sales/' + randomUUID();
  order.lines[0].quantity = 1;
  assert.equal((await call(b, author, extra, { version: 0, command: 'submit', order }, makerScope)).status, 200);
  assert.equal((await call(b, checker, extra, approve, checkerScope)).status, 200);
  assert.match((await reader.read()).value, /"quantity":2/);
  await call(b, author, '/session', undefined, undefined, 'DELETE');
  assert.equal((await reader.read()).done, true);
  assert.equal((await call(a, author, winner)).status, 401);
  await stop(a.child);
  const restarted = await instance();
  const ms = [];
  await Promise.all(Array.from({ length: 12 }, async (_, i) => {
    const node = i % 2 ? b : restarted;
    for (let n = 0; n < 10; n++) {
      const start = performance.now();
      const response = n % 3 ? await call(node, checker, winner) :
        await call(node, checker, winner, approve, checkerScope);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).version, 2);
      ms.push(performance.now() - start);
    }
  }));
  ms.sort((x, y) => x - y);
  assert.equal(ms.length, 120);
  t.diagnostic('Loopback · 2 API processes · 12 clients · 120 reads/replays · p50 ' +
    ms[59].toFixed(1) + ' ms · p95 ' + ms[113].toFixed(1) + ' ms');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sales_events WHERE action='approve'").get().n, 2);
  assert.equal(db.prepare("SELECT quantity FROM products WHERE tenant='a' AND id=101").get().quantity, 2);
});
