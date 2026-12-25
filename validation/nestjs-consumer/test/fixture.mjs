// Tests own the database and session issuance. Never imported by generated/src.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { InitialSales1780000000000 } from '../dist/database/migrations/initial.js';
import { createApi } from '../dist/app.config.js';

async function freePort() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  socket.close();
  await once(socket, 'close');
  return port;
}

// Takes every connection of the default pool, one at a time so a slow machine can keep up.
export async function withFullPool(db, run) {
  const runners = [];
  try {
    while (runners.length < 10) {
      runners.push(db.createQueryRunner());
      await runners.at(-1).connect();
    }
    return await run();
  } finally { await Promise.all(runners.map(runner => runner.release())); }
}

export async function start(port = 0, { legacy = false } = {}) {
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
    try { await app?.close(); } finally { await stop(postgres); }
  };
  try {
    await postgres.initialise();
    await postgres.start();
    const logs = [];
    const url = 'postgresql://postgres:' + password + '@127.0.0.1:' + dbPort + '/postgres';
    if (legacy) {
      const old = await new DataSource({ type: 'postgres', url, migrations: [InitialSales1780000000000] }).initialize();
      try {
        await old.runMigrations();
        await old.query("INSERT INTO mdm_products VALUES ('existing', 400, 'Ổi', 15000)");
        await old.query("INSERT INTO inventory_stock VALUES ('existing', 400, 17)");
      } finally { await old.destroy(); }
    }
    app = await createApi(url, entry => logs.push(entry), true);
    const db = app.get(DataSource);
    const scopes = {};
    async function grant(token, tenant, actor, role, read = false, write = false) {
      const hash = createHash('sha256').update(token).digest('hex');
      const scope = randomUUID();
      await db.query(`INSERT INTO app_sessions(token_hash,scope,expires_at,tenant,actor,role,product_read,product_write)
        VALUES ($1,$2,now()+interval '1 hour',$3,$4,$5,$6,$7)`, [hash, scope, tenant, actor, role, read, write]);
      scopes[token] = scope;
    }
    for (const tenant of ['a', 'b']) {
      await grant(tenant + '-editor', tenant, 'editor', null, true, true);
      await grant(tenant + '-viewer', tenant, 'viewer', null, true);
      await grant(tenant + '-author', tenant, 'writer', 'author');
      await grant(tenant + '-approver', tenant, 'reviewer', 'approver');
      await db.query('INSERT INTO mdm_customers VALUES($1,1,$2)', [tenant, tenant === 'a' ? 'An' : 'Bình']);
      await db.query("INSERT INTO mdm_products(tenant,id,name,price,code) VALUES($1,101,'Táo',12000,'TAO'), ($1,102,'Bưởi',20000,'BUOI')", [tenant]);
      await db.query('INSERT INTO inventory_stock VALUES($1,101,9),($1,102,6)', [tenant]);
    }
    await db.query("SELECT setval('product_ids', (SELECT max(id) FROM mdm_products))");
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
    return { db, logs, call, grant, scopes, shutdown, url };
  } catch (error) {
    await shutdown();
    throw error;
  }
}

// On Windows postgres.stop() runs taskkill /t, which kills the children first. The postmaster then starts new ones
// that keep the data folder and stderr open. Stop only the postmaster: its children exit, and 'close' fires after the last.
async function stop(postgres) {
  const server = postgres.process;
  if (process.platform !== 'win32' || !server) return postgres.stop();
  if (server.kill()) await once(server, 'close');
  postgres.process = undefined;
  await rm(postgres.options.databaseDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
