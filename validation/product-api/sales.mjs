import { createHash } from 'node:crypto';

const reply = (status, body = {}) => ({ status, body });
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const isPrice = n => Number.isInteger(n) && n > 0 && n <= 10_000_000;
const idOf = n => typeof n === 'string' && /^[1-9]\d{0,8}$/.test(n);

export function salesApi(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales_access (
      hash TEXT PRIMARY KEY REFERENCES sessions(hash) ON DELETE CASCADE,
      role TEXT CHECK(role IN ('author','approver')) NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customers (
      tenant TEXT, id TEXT, name TEXT NOT NULL, PRIMARY KEY(tenant,id)
    );
    CREATE TABLE IF NOT EXISTS prices (
      tenant TEXT, id INTEGER, price INTEGER NOT NULL CHECK(price BETWEEN 1 AND 10000000),
      PRIMARY KEY(tenant,id), FOREIGN KEY(tenant,id) REFERENCES products(tenant,id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS sales_orders (
      tenant TEXT, id TEXT, author TEXT NOT NULL, version INTEGER NOT NULL,
      status TEXT NOT NULL, payload TEXT NOT NULL, lastDigest TEXT NOT NULL, PRIMARY KEY(tenant,id)
    );
    CREATE TABLE IF NOT EXISTS sales_events (
      sequence INTEGER PRIMARY KEY, tenant TEXT NOT NULL, orderId TEXT NOT NULL, version INTEGER NOT NULL,
      actor TEXT NOT NULL, action TEXT NOT NULL, requestId TEXT NOT NULL, occurredAt INTEGER NOT NULL,
      UNIQUE(tenant,orderId,version)
    );
  `);
  const one = (sql, ...params) => db.prepare(sql).get(...params);
  const run = (sql, ...params) => db.prepare(sql).run(...params);
  const priced = `SELECT CAST(p.id AS TEXT) AS id,p.name,p.quantity,prices.price
    FROM products p JOIN prices USING(tenant,id) WHERE p.tenant=?`;
  const items = db.prepare(priced + ' ORDER BY p.id LIMIT 501');
  const item = db.prepare(priced + ' AND p.id=?');
  function directory(user, role, order) {
    const rows = items.all(user.tenant);
    const customers = db.prepare('SELECT id,name FROM customers WHERE tenant=? ORDER BY id LIMIT 501').all(user.tenant);
    const hasMore = { customers: customers.length > 500, items: rows.length > 500 };
    rows.splice(500);
    customers.splice(500);
    // An open order keeps its own rows, even beyond the limit.
    if (order) {
      const add = (list, id, row) => { if (row && !list.some(entry => entry.id === id)) list.push(row); };
      add(customers, order.customerId, one('SELECT id,name FROM customers WHERE tenant=? AND id=?', user.tenant, order.customerId));
      for (const { id } of order.lines) add(rows, id, item.get(user.tenant, id));
    }
    return reply(200, {
      scope: user.scope, role, hasMore, customers,
      items: rows.map(({ id, name, price }) => ({ id, name, price })),
      stock: Object.fromEntries(rows.map(row => [row.id, row.quantity])),
    });
  }

  // Rebuild the write DTO. The browser never determines price, author, tenant or total.
  function normalize(input, tenant) {
    if (typeof input.customerId !== 'string' ||
        !one('SELECT 1 FROM customers WHERE tenant=? AND id=?', tenant, input.customerId) ||
        !Array.isArray(input.lines) || !input.lines.length || input.lines.length > 500) return null;
    const attachment = input.attachment;
    if (attachment !== null && (typeof attachment?.name !== 'string' ||
        !/^[\w .-]{1,80}\.txt$/i.test(attachment.name) || typeof attachment.text !== 'string' ||
        !attachment.text.trim() || attachment.text.includes('\0') || Buffer.byteLength(attachment.text) > 4096)) return null;
    const lines = [];
    const seen = new Set();
    let total = 0;
    for (const line of input.lines) {
      if (!line || !idOf(line.id) || seen.has(line.id)) return null;
      const { id, quantity, discount } = line;
      const price = item.get(tenant, id)?.price;
      if (!isPrice(price) || price !== line.price || !Number.isInteger(quantity) || quantity < 1 || quantity > 10000 ||
          !Number.isInteger(discount) || discount < 0 || discount > 30) return null;
      lines.push({ id, quantity, price, discount });
      total += Math.round(price * quantity * (100 - discount) / 100);
      seen.add(id);
    }
    return { customerId: input.customerId, lines, total,
      attachment: attachment && { name: attachment.name, text: attachment.text } };
  }

  const decides = command => command === 'approve' || command === 'reject';
  const commandHash = ({ actor }, { command, version, order }) =>
    digest([actor, command, version, decides(command) ? null : order]);

  function change(user, role, id, input, requestId, previous) {
    const { tenant, actor } = user;
    const { command, version } = input;
    if (!['save', 'submit', 'approve', 'reject'].includes(command) || !Number.isSafeInteger(version) || version < 0) return reply(400);
    const approve = command === 'approve';
    const decision = decides(command);
    if (role !== (decision ? 'approver' : 'author') || (decision && previous?.author === actor)) return reply(403);
    const hash = commandHash(user, input);
    if (previous?.lastDigest === hash) return reply(200, JSON.parse(previous.payload));
    if ((previous?.version ?? 0) !== version) return reply(412);
    if (decision ? previous?.status !== 'submitted' : previous && previous.status !== 'draft') return reply(409);
    const source = decision ? JSON.parse(previous.payload) : input.order;
    // A returned order keeps what was submitted, even when its prices are no longer valid.
    const data = command === 'reject' ? source : source && normalize(source, tenant);
    if (!data) return reply(422);
    if (approve || command === 'submit') {
      for (const line of data.lines) {
        if (approve) {
          const changed = run('UPDATE products SET quantity=quantity-? WHERE tenant=? AND id=? AND quantity>=?',
            line.quantity, tenant, line.id, line.quantity);
          if (changed.changes !== 1) return reply(409);
        } else if (one('SELECT quantity FROM products WHERE tenant=? AND id=?', tenant, line.id).quantity < line.quantity) {
          return reply(409);
        }
      }
    }
    const status = approve ? 'approved' : command === 'submit' ? 'submitted' : 'draft';
    const order = { ...data, id, version: version + 1, status };
    run(`INSERT INTO sales_orders VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(tenant,id) DO UPDATE SET version=excluded.version,status=excluded.status,
      payload=excluded.payload,lastDigest=excluded.lastDigest`,
      tenant, id, previous?.author ?? actor, order.version, status, JSON.stringify(order), hash);
    run('INSERT INTO sales_events(tenant,orderId,version,actor,action,requestId,occurredAt) VALUES(?,?,?,?,?,?,?)',
      tenant, id, order.version, actor, command, requestId, Date.now());
    return reply(200, order);
  }

  function handle(req, input, user, requestId) {
    const { tenant, actor } = user;
    const role = one('SELECT role FROM sales_access WHERE hash=?', user.hash)?.role;
    if (!role) return reply(403);
    const lookup = /^\/sales\/directory(?:\?order=([^&]*))?$/.exec(req.url);
    if (req.method === 'GET' && lookup && lookup[1] === undefined) return directory(user, role);
    if (lookup && !uuid.test(lookup[1])) return reply(400);
    const [, , id, suffix, ...extra] = lookup ? ['', '', lookup[1]] : req.url.split('/');
    if (!uuid.test(id) || extra.length || (suffix !== undefined && suffix !== 'history')) return reply(404);
    const read = () => one('SELECT * FROM sales_orders WHERE tenant=? AND id=?', tenant, id);
    const hidden = row => row && (role === 'author' ? row.author !== actor : row.status === 'draft');
    if (req.method === 'GET') {
      const row = read();
      if (!row || hidden(row)) return reply(404);
      if (lookup) return directory(user, role, JSON.parse(row.payload));
      if (suffix === 'history') return reply(200, db.prepare(`SELECT version,action,occurredAt FROM sales_events
        WHERE tenant=? AND orderId=? ORDER BY version`).all(tenant, id));
      return reply(200, JSON.parse(row.payload));
    }
    if (req.method !== 'PUT' || suffix || lookup) return reply(405);
    if (req.headers['x-view-scope'] !== user.scope) return reply(409);
    db.exec('BEGIN IMMEDIATE');
    try {
      // An account can be revoked while this writer waits for another process.
      const active = one(`SELECT role FROM sales_access JOIN sessions USING(hash)
        WHERE hash=? AND scope=? AND expires>?`, user.hash, user.scope, Date.now());
      if (active?.role !== role) {
        db.exec('ROLLBACK');
        return reply(401);
      }
      const row = read();
      const repeated = row?.lastDigest === commandHash(user, input);
      const result = hidden(row) && !repeated ? reply(404) : change(user, role, id, input, requestId, row);
      db.exec(result.status === 200 ? 'COMMIT' : 'ROLLBACK');
      return result;
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK');
      throw error;
    }
  }
  return { handle };
}
