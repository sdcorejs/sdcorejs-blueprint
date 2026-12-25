import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { environment } from '../dist/configurations/environment.config.js';
import { main } from '../dist/main.js';
import { NotificationClient } from '../dist/integrations/notification/notification.client.js';
import { deliver } from '../dist/workers/outbox.worker.js';
import { Outbox } from '../dist/infrastructure/outbox/outbox.module.js';
import { failure } from '../dist/shared/diagnostics/failure.js';
import { OrderPolicy } from '../dist/modules/sales/features/order/order.policy.js';
import { start } from './fixture.mjs';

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
