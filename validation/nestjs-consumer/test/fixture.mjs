// Tests own the database and session issuance. Never imported by generated/src.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { createApi } from '../dist/app.js';

async function freePort() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  socket.close();
  await once(socket, 'close');
  return port;
}

export async function start(port = 0) {
  const dbPort = await freePort();
  const password = randomBytes(24).toString('hex');
  const postgres = new EmbeddedPostgres({
    databaseDir: await mkdtemp(join(tmpdir(), 'bp-pg-')), port: dbPort,
    user: 'postgres', password, authMethod: 'scram-sha-256', persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', '127.0.0.1', '-k', ''],
    autoRehydrateSymlinks: true, onLog() {},
  });
  let app;
  const shutdown = async () => {
    try { await app?.close(); } finally { await postgres.stop(); }
  };
  try {
    await postgres.initialise();
    await postgres.start();
    const logs = [];
    const url = 'postgresql://postgres:' + password + '@127.0.0.1:' + dbPort + '/postgres';
    app = await createApi(url, entry => logs.push(entry), true);
    const db = app.get(DataSource);
    const scopes = {};
    async function grant(token, tenant, actor, role) {
      const hash = createHash('sha256').update(token).digest('hex');
      const scope = randomUUID();
      await db.query(`INSERT INTO app_sessions(token_hash,scope,expires_at,tenant,actor,role)
        VALUES ($1,$2,now()+interval '1 hour',$3,$4,$5)`, [hash, scope, tenant, actor, role]);
      scopes[token] = scope;
    }
    for (const tenant of ['a', 'b']) {
      await grant(tenant + '-author', tenant, 'writer', 'author');
      await grant(tenant + '-approver', tenant, 'reviewer', 'approver');
      await db.query('INSERT INTO mdm_customers VALUES($1,1,$2)', [tenant, tenant === 'a' ? 'An' : 'Bình']);
      await db.query("INSERT INTO mdm_products VALUES($1,101,'Táo',12000), ($1,102,'Bưởi',20000)", [tenant]);
      await db.query('INSERT INTO inventory_stock VALUES($1,101,9),($1,102,6)', [tenant]);
    }
    await grant('other', 'a', 'colleague', 'author');
    await grant('self', 'a', 'writer', 'approver');
    await app.listen(port, '127.0.0.1');
    const origin = await app.getUrl();
    async function call(token, path, data, options = {}) {
      const headers = {
        Authorization: 'Bearer ' + token,
        ...(data && { 'Content-Type': 'application/json', 'X-View-Scope': scopes[token] }),
        ...options.headers,
      };
      return fetch(origin + path, {
        method: options.method ?? (data ? 'PUT' : 'GET'), headers,
        body: data && JSON.stringify(data), signal: AbortSignal.timeout(8000),
      });
    }
    return { db, logs, call, grant, scopes, shutdown };
  } catch (error) {
    await shutdown();
    throw error;
  }
}
