// Reference HTTP adapter for the React consumers. Session provisioning belongs to the host.
import { createHash, randomUUID } from 'node:crypto';
import { salesApi } from './sales.mjs';

const digest = token => createHash('sha256').update(token).digest('hex');
const result = (status, body = {}) => ({ status, body });
const event = data => 'data: ' + JSON.stringify(data) + '\n\n';

export function productApi(db, log = info => console.info(JSON.stringify(info))) {
  db.exec(`
    PRAGMA busy_timeout = 3000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, tenant TEXT NOT NULL, actor TEXT NOT NULL, scope TEXT UNIQUE NOT NULL,
      canWrite INTEGER NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      tenant TEXT NOT NULL, id INTEGER NOT NULL, name TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1, quantity INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (tenant, id)
    );
    CREATE INDEX IF NOT EXISTS product_names ON products(tenant, name COLLATE NOCASE, id);
    CREATE TABLE IF NOT EXISTS creates (
      tenant TEXT NOT NULL, actor TEXT NOT NULL, intent TEXT NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (tenant, actor, intent)
    );
    CREATE TABLE IF NOT EXISTS favorites (
      tenant TEXT NOT NULL, actor TEXT NOT NULL, id INTEGER NOT NULL,
      PRIMARY KEY (tenant, actor, id)
    );
  `);
  db.function('lower_vi', { deterministic: true }, name => name.toLocaleLowerCase('vi'));
  const sales = salesApi(db);
  const streams = new Set();
  const one = (sql, ...values) => db.prepare(sql).get(...values);
  const run = (sql, ...values) => db.prepare(sql).run(...values);
  const session = hash => one('SELECT * FROM sessions WHERE hash = ? AND expires > ?', hash, Date.now());

  function grant({ token, tenant, actor, write, salesRole, expires = Date.now() + 3600000 }) {
    if (salesRole && !['author', 'approver'].includes(salesRole)) throw new Error('Invalid Sales role');
    run('INSERT INTO sessions VALUES (?,?,?,?,?,?)', digest(token), tenant, actor, randomUUID(), Number(write), expires);
    if (salesRole) run('INSERT INTO sales_access VALUES (?,?)', digest(token), salesRole);
  }

  function create({ tenant, actor }, intent, name) {
    // Synchronous transaction: the record and the replay response commit together.
    db.exec('BEGIN IMMEDIATE');
    try {
      const old = one('SELECT payload FROM creates WHERE tenant=? AND actor=? AND intent=?', tenant, actor, intent);
      if (old) {
        const saved = JSON.parse(old.payload);
        db.exec('COMMIT');
        return saved.name === name ? result(200, saved) : result(409);
      }
      const { id } = one('SELECT COALESCE(MAX(id),0)+1 AS id FROM products WHERE tenant=?', tenant);
      if (id > 999999999) throw new Error('Product ID limit');
      const saved = { id: String(id), name, version: 1 };
      run('INSERT INTO products (tenant,id,name) VALUES (?,?,?)', tenant, id, name);
      run('INSERT INTO creates VALUES (?,?,?,?)', tenant, actor, intent, JSON.stringify(saved));
      db.exec('COMMIT');
      return result(201, saved);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function list(tenant, query, countOnly) {
    const { pageNumber, pageSize, orders, filters = [] } = query;
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 0 || !Number.isSafeInteger(pageSize)
        || pageSize < 1 || pageSize > 100 || !Number.isSafeInteger(pageNumber * pageSize)
        || !Array.isArray(orders) || orders.length !== 1 || orders[0]?.field !== 'name'
        || !['ASC', 'DESC'].includes(orders[0].direction)
        || !Array.isArray(filters) || filters.length > 1) return result(400);
    const filter = filters[0];
    if (filters.length && (filter?.field !== 'name' || filter.operator !== 'CONTAIN'
        || typeof filter.data !== 'string' || filter.data.length > 80)) return result(400);
    const term = filter?.data.toLocaleLowerCase('vi') ?? '';
    const where = term ? 'tenant = ? AND instr(lower_vi(name), ?) > 0' : 'tenant = ?';
    const args = term ? [tenant, term] : [tenant];
    const order = orders[0].direction === 'DESC' ? 'DESC' : 'ASC';
    const { total } = one('SELECT COUNT(*) AS total FROM products WHERE ' + where, ...args);
    if (countOnly) return result(200, { total });
    const items = db.prepare(`
      SELECT CAST(id AS TEXT) AS id, name FROM products WHERE ${where}
      ORDER BY name COLLATE NOCASE ${order}, products.id ASC LIMIT ? OFFSET ?
    `).all(...args, pageSize, pageNumber * pageSize);
    return result(200, { items, total });
  }

  // Bound the per-instance work. Polling a current snapshot also sees commits from
  // another process sharing the WAL database. This is not a durable event stream.
  function subscribe(res, hash, user, id) {
    if (streams.size >= 100) return result(429);
    const started = Date.now();
    let last, heartbeat = started;
    function emit() {
      try {
        const now = Date.now();
        if (now - started >= 60000 || session(hash)?.scope !== user.scope) return res.end();
        if (res.writableNeedDrain) return;
        const stock = one('SELECT quantity FROM products WHERE tenant=? AND id=?', user.tenant, id);
        if (!stock) return res.end();
        if (stock.quantity !== last) {
          res.write(event(stock));
          last = stock.quantity;
        } else if (now - heartbeat >= 10000) {
          res.write(': alive\n\n');
          heartbeat = now;
        }
      } catch { res.end(); }
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' });
    const timer = setInterval(emit, 500);
    streams.add(timer);
    res.once('close', () => { clearInterval(timer); streams.delete(timer); });
    emit();
  }

  function route(req, res, data, hash, requestId) {
    const { url, method } = req;
    const user = session(hash);
    if (!user) return result(401);
    const { actor, tenant, scope, canWrite } = user;
    const expected = req.headers['x-view-scope'];
    if (expected !== undefined && expected !== scope) return result(409);
    if (url.startsWith('/sales/')) return sales.handle(req, data, user, requestId);
    if (url === '/session') {
      if (method === 'GET') return result(200, { scope, read: true, write: Boolean(canWrite) });
      if (method !== 'DELETE') return result(405);
      run('DELETE FROM sessions WHERE hash=?', hash);
      return result(204);
    }
    if (req.headers['x-include-view'] === '1') {
      res.setHeader('X-View-Scope', scope);
      res.setHeader('X-Can-Write', canWrite ? '1' : '0');
    }
    if ((url === '/products/search' || url === '/products/count') && method === 'POST') {
      return list(tenant, data, url === '/products/count');
    }
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (url === '/products' && method === 'POST') {
      if (!canWrite) return result(403);
      const key = req.headers['idempotency-key'];
      if (!key || !/^[a-f0-9-]{36}$/i.test(key) || !name || name.length > 80) return result(400);
      return create(user, key, name);
    }
    const match = /^\/products\/([1-9]\d{0,8})(?:\/(stock|star|events))?$/.exec(url);
    if (!match) return result(404);
    const [, id, resource] = match;
    const row = one('SELECT name, version, quantity FROM products WHERE tenant=? AND id=?', tenant, id);
    if (!row) return result(404);
    if (method === 'GET') {
      if (resource === 'stock') return result(200, { quantity: row.quantity });
      if (resource === 'events') return subscribe(res, hash, user, id);
      if (resource) return result(405);
      const starred = !!one('SELECT id FROM favorites WHERE tenant=? AND actor=? AND id=?', tenant, actor, id);
      return result(200, { id, name: row.name, version: row.version, starred });
    }
    if (!canWrite) return result(403);
    if (method !== 'PUT' || resource === 'events') return result(405);
    if (resource === 'star') {
      if (typeof data.starred !== 'boolean') return result(400);
      if (data.starred) run('INSERT OR IGNORE INTO favorites VALUES (?,?,?)', tenant, actor, id);
      else run('DELETE FROM favorites WHERE tenant=? AND actor=? AND id=?', tenant, actor, id);
      return result(200, { starred: data.starred });
    }
    if (resource === 'stock') {
      if (!Number.isSafeInteger(data.quantity) || data.quantity < 0) return result(400);
      run('UPDATE products SET quantity=? WHERE tenant=? AND id=?', data.quantity, tenant, id);
      return result(200, { quantity: data.quantity });
    }
    if (!name || name.length > 80) return result(400);
    if (!req.headers['if-match']) return result(428);
    if (req.headers['if-match'] !== '"' + row.version + '"') return result(412);
    const updated = run('UPDATE products SET name=?, version=version+1 WHERE tenant=? AND id=? AND version=?',
      name, tenant, id, row.version);
    if (updated.changes !== 1) return result(412);
    return result(200, { id, name, version: row.version + 1 });
  }

  async function handle(req, res, reply = ({ status, body }) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  }) {
    const requestId = randomUUID();
    const started = performance.now();
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('Cache-Control', 'private, no-store');
    res.once('close', () => {
      const route = req.url.split('?')[0] === '/sales/directory' ? '/sales/directory'
        : /^\/sales\/[a-f0-9-]{36}(\/history)?$/i.test(req.url)
          ? '/sales/:id' + (req.url.endsWith('/history') ? '/history' : '')
          : /^\/(?:session|products(?:\/search|\/count|\/\d+(?:\/(?:stock|star|events))?)?)$/.test(req.url)
        ? req.url.replace(/\/\d+/, '/:id') : 'unknown';
      log({ requestId, route, method: req.method, status: res.writableFinished ? res.statusCode : 499,
        durationMs: Math.round(performance.now() - started) });
    });
    try {
      const auth = /^Bearer ([\w.-]{1,256})$/.exec(req.headers.authorization ?? '');
      if (!auth) return reply(result(401));
      let body = '';
      let bytes = 0;
      req.setEncoding('utf8');
      for await (const chunk of req) {
        bytes += Buffer.byteLength(chunk);
        body += chunk;
        if (bytes > (req.url.startsWith('/sales/') ? 98304 : 16384)) return reply(result(413));
      }
      let data;
      try { data = body ? JSON.parse(body) : {}; }
      catch { return reply(result(400)); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(result(400));
      const response = route(req, res, data, digest(auth[1]), requestId);
      if (response) reply(response);
    } catch {
      if (res.headersSent) res.end();
      else reply(result(500));
    }
  }

  return { handle, grant };
}
