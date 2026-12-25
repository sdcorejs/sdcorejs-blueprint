import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { environment } from '../dist/configurations/environment.config.js';
import { main } from '../dist/main.js';
import { migrations } from '../dist/database/database.module.js';
import { NotificationClient } from '../dist/integrations/notification/notification.client.js';
import { deliver } from '../dist/workers/outbox.worker.js';
import { Outbox } from '../dist/infrastructure/outbox/outbox.module.js';
import { busy, failure } from '../dist/shared/diagnostics/failure.js';
import { OrderPolicy } from '../dist/modules/sales/features/order/order.policy.js';
import { DataSource } from 'typeorm';
import { start, withFullPool } from './fixture.mjs';

let api, queue;
before(async () => { api = await start(); queue = new Outbox(api.db); });
after(async () => api?.shutdown());
beforeEach(async () => {
  await api.db.query('TRUNCATE approval_outbox');
  await api.db.query("UPDATE inventory_stock SET quantity=9 WHERE tenant='a' AND id=101");
});

test('config stops on invalid input without leaking the supplied value, migration command is repeatable', async () => {
  assert.throws(() => environment({ PORT: '65536', DATABASE_URL: 'https://private' }),
    { message: 'Invalid configuration: DATABASE_URL, PORT' });
  assert.deepEqual(environment({ DATABASE_URL: api.url }), { DATABASE_URL: api.url, HOST: '127.0.0.1', PORT: 3000 });
  assert.throws(() => new NotificationClient(new URL('http://example.org/notify'), 'secret'));
  assert.throws(() => new NotificationClient(new URL('https://example.org'), ''));
  await main({ DATABASE_URL: api.url }, 'migrate');
  assert.deepEqual(await api.db.runMigrations(), []);
});

test('a process that cannot start reports the field or driver code, never the value', async () => {
  const run = (env, ...args) => new Promise(resolve => {
    execFile(process.execPath, ['dist/main.js', ...args], { env: { ...process.env, ...env } },
      (error, stdout, stderr) => resolve({ code: error?.code, output: stdout + stderr }));
  });
  const secret = 'do-not-print';
  const [fields, offline, mode] = await Promise.all([
    run({ DATABASE_URL: 'https://' + secret, PORT: '99999' }),
    run({ DATABASE_URL: 'postgresql://app:' + secret + '@127.0.0.1:1/app' }, 'migrate'),
    run({ DATABASE_URL: api.url }, secret),
  ]);
  for (const result of [fields, offline, mode]) {
    assert.equal(result.code, 1);
    assert(!result.output.includes(secret));
    assert.match(result.output, /"event":"process_failed"/);
  }
  assert.match(fields.output, /"message":"Invalid configuration: DATABASE_URL, PORT"/);
  assert.match(offline.output, /"code":"ECONNREFUSED"/);
  assert.match(mode.output, /"message":"Unknown command"/);
});

test('failure keeps the position and drops messages that can quote input', () => {
  const error = new Error('invalid input syntax for type integer: "private"\n at private:1:1');
  const result = failure(Object.assign(error, { code: '22P02', detail: 'private', parameters: ['private'] }));
  assert.equal(result.code, '22P02');
  assert.match(result.at[0], /operations\.test\.mjs:\d+:\d+/);
  assert(!JSON.stringify(result).includes('private'));
  assert.deepEqual(failure('private'), { name: 'string' });
});

test('only errors raised before a commit count as busy', () => {
  const coded = code => Object.assign(new Error('x'), { code });
  for (const code of ['ECONNREFUSED', '53300', '57P03', '55P03', '40P01']) assert(busy(coded(code)), code);
  for (const code of ['ECONNRESET', '57P01', '08006', '57014', '23505', '40001']) assert(!busy(coded(code)), code);
  assert(!busy(new Error('Connection terminated unexpectedly')));
  assert(!busy('timeout exceeded when trying to connect'));
});

test('liveness ignores the database, readiness needs a connection and every migration', async () => {
  const probe = async path => {
    const r = await api.call('missing', '/health/' + path);
    return [r.status, await r.json(), r.headers.get('x-request-id')];
  };
  const cause = id => api.logs.find(entry => entry.requestId === id).error;
  assert.deepEqual((await probe('live')).slice(0, 2), [200, { status: 'ok' }]);
  assert.deepEqual((await probe('ready')).slice(0, 2), [200, { status: 'ok' }]);
  for (const path of ['/session', '/permissions', '/products', '/sales/directory']) {
    assert.equal((await api.call('missing', path)).status, 401, path);
  }
  const last = migrations.at(-1).name;
  await api.db.query('UPDATE migrations SET name=$1 WHERE name=$2', ['pending', last]);
  try {
    const [status, body, requestId] = await probe('ready');
    assert.deepEqual([status, body], [503, { code: 'NOT_READY', requestId }]);
    assert.equal((await probe('live'))[0], 200);
  } finally { await api.db.query('UPDATE migrations SET name=$1 WHERE name=$2', [last, 'pending']); }
  await api.db.query('ALTER TABLE migrations RENAME TO hidden');
  try {
    const [status, body, requestId] = await probe('ready');
    assert.deepEqual([status, body], [503, { code: 'NOT_READY', requestId }]);
    assert.equal(cause(requestId).code, '42P01');
  } finally { await api.db.query('ALTER TABLE hidden RENAME TO migrations'); }
  const [ready, live] = await withFullPool(api.db, () => Promise.all([probe('ready'), probe('live')]));
  assert.deepEqual([ready[0], ready[1].code, live[0]], [503, 'NOT_READY', 200]);
  assert.equal((await probe('ready'))[0], 200);
});

test('receipts from the previous release get an age and only expired ones are pruned', async () => {
  await api.db.query('CREATE DATABASE upgrade');
  const url = api.url.replace(/postgres$/, 'upgrade');
  const age = migrations.findIndex(item => item.name.startsWith('ProductReceiptAge'));
  const insert = `INSERT INTO product_creates(tenant,actor,intent,digest,response)
    SELECT 'a','editor',gen_random_uuid(),'x','{}' FROM generate_series(1,$1::int)`;
  const old = await new DataSource({ type: 'postgres', url, migrations: migrations.slice(0, age) }).initialize();
  try {
    await old.runMigrations();
    await old.query(insert, [1]);
    await main({ DATABASE_URL: url }, 'migrate');
    await old.query(insert, [1]);
    const [ages] = await old.query(`SELECT count(*)::int AS n FROM product_creates
      WHERE created_at BETWEEN now()-interval '1 minute' AND now()`);
    assert.equal(ages.n, 2);
    await old.query(insert, [2500]);
    await old.query("UPDATE product_creates SET created_at=now()-interval '31 days' WHERE ctid IN (SELECT ctid FROM product_creates LIMIT 2500)");
    await old.query("UPDATE product_creates SET created_at=now()-interval '29 days' WHERE created_at>now()-interval '1 day'");
    const lines = [];
    const info = console.info;
    console.info = line => lines.push(JSON.parse(line));
    try { for (let i = 0; i < 2; i++) await main({ DATABASE_URL: url }, 'prune'); }
    finally { console.info = info; }
    assert.deepEqual(lines, [{ deleted: 2500 }, { deleted: 0 }]);
    assert.equal((await old.query('SELECT count(*)::int AS n FROM product_creates'))[0].n, 2);
  } finally { await old.destroy(); }
});

const approve = { command: 'approve', version: 1 };
test('policy checks role, originator, version and allowed transition independently', () => {
  const policy = new OrderPolicy();
  const row = { status: 'submitted', author: 'writer', version: 1 };
  assert.throws(() => policy.requireRole({ role: 'author' }, approve), { status: 403 });
  assert.throws(() => policy.checkOwner({ actor: 'writer' }, approve, row), { status: 403 });
  assert.throws(() => policy.transition({ ...approve, version: 2 }, row), { status: 412 });
  assert.throws(() => policy.transition(approve, { ...row, status: 'draft' }), { status: 409 });
  assert.doesNotThrow(() => policy.transition(approve, row));
  const reject = { ...approve, command: 'reject' };
  assert.throws(() => policy.requireRole({ role: 'author' }, reject), { status: 403 });
  assert.throws(() => policy.checkOwner({ actor: 'writer' }, reject, row), { status: 403 });
  assert.throws(() => policy.transition(reject, { ...row, status: 'approved' }), { status: 409 });
  assert.doesNotThrow(() => policy.transition(reject, row));
});

async function submit() {
  const path = '/sales/' + randomUUID();
  const response = await api.call('a-author', path, {
    command: 'submit', version: 0, order: { customerId: '1', attachment: null,
      lines: [{ id: '101', quantity: 1, discount: 0, price: 12000 }] },
  });
  assert.equal(response.status, 200);
  return path;
}

const due = () => api.db.query("UPDATE approval_outbox SET available_at=now()-interval '1 second' WHERE delivered_at IS NULL");
const queued = async () => api.db.query('SELECT * FROM approval_outbox WHERE delivered_at IS NULL');

test('outbox failure rolls back all writes and retry of an approval emits exactly one event', async () => {
  const path = await submit();
  await api.db.query('ALTER TABLE approval_outbox ADD CONSTRAINT simulate_outage CHECK(false) NOT VALID');
  try {
    assert.equal((await api.call('a-approver', path, approve)).status, 500);
    assert.equal((await (await api.call('a-author', path)).json()).status, 'submitted');
    assert.equal((await (await api.call('a-author', path + '/history')).json()).length, 1);
    assert.equal((await (await api.call('a-author', '/sales/directory')).json()).stock['101'], 9);
    assert.equal((await queued()).length, 0);
  } finally { await api.db.query('ALTER TABLE approval_outbox DROP CONSTRAINT simulate_outage'); }
  const result = await api.call('a-approver', path, approve);
  assert.equal(result.status, 200);
  assert.equal((await api.call('a-approver', path, approve)).status, 200);
  const events = await queued();
  assert.equal(events.length, 1);
  assert.equal(events[0].event_id, result.headers.get('x-request-id'));
  assert.equal(events[0].order_id, path.slice(7));
});

test('HTTP failure then two concurrent workers deliver the same event ID to a loopback receiver', async () => {
  const path = await submit();
  assert.equal((await api.call('a-approver', path, approve)).status, 200);
  const seen = [];
  const server = createServer(async (request, response) => {
    let data = '';
    for await (const part of request) data += part;
    seen.push({ body: JSON.parse(data), key: request.headers['idempotency-key'], auth: request.headers.authorization });
    response.writeHead(seen.length === 1 ? 503 : 204).end();
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const client = new NotificationClient(new URL('http://127.0.0.1:' + server.address().port), 'fixture');
    assert.deepEqual(await deliver(queue, client), { failed: 1, delivered: 0 });
    const [pending] = await queued();
    assert.equal(pending.attempts, 1);
    assert.equal(pending.lease, null);
    assert.equal(await queue.claim(), undefined);
    await due();
    const results = await Promise.all([deliver(queue, client), deliver(new Outbox(api.db), client)]);
    assert.equal(results[0].delivered + results[1].delivered, 1);
    assert.equal(seen.length, 2);
    assert.deepEqual(seen[1], seen[0]);
    assert.deepEqual(seen[0], {
      key: pending.event_id, auth: 'Bearer fixture', body: { tenant: 'a', orderId: pending.order_id,
        version: 2, type: 'order.approved', eventId: pending.event_id },
    });
    assert.equal((await queued()).length, 0);
  } finally { server.close(); await once(server, 'close'); }
});

test('expired lease cannot acknowledge another claim and five attempts stop automatic retries', async () => {
  const path = await submit();
  assert.equal((await api.call('a-approver', path, approve)).status, 200);
  const stale = await queue.claim();
  await due();
  const next = await queue.claim();
  assert.notEqual(stale.lease, next.lease);
  assert.equal(await queue.settle(stale, true), false);
  assert.equal(await queue.settle(next, false), true);
  for (let i = 3; i <= 5; i++) {
    await due();
    const claim = await queue.claim();
    assert.equal(claim.eventId, stale.eventId);
    await queue.settle(claim, false);
  }
  await due();
  assert.equal(await queue.claim(), undefined);
  assert.equal((await queued())[0].attempts, 5);
});
