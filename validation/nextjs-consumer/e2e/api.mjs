// Loopback-only upstream. Test identities and control routes never enter generated/src.
import { createServer } from 'node:http';

import { DatabaseSync } from 'node:sqlite';
import { productApi } from '../../product-api/api.mjs';

import { seedSales } from '../../product-api/sales.fixture.mjs';
import { catalog } from './catalog-data.mjs';

let slugVi, historyFail;
const db = new DatabaseSync(':memory:');
const events = [];
const api = productApi(db, event => events.push(event));
let stockReads, writes, timeout, failStar, failSave, failRead, publicName, publicReads;
function reset() {
  events.length = 0;
  publicName = 'Cam';
  slugVi = 'cam';
  historyFail = false;
  stockReads = writes = publicReads = 0;
  failStar = timeout = failSave = failRead = false;
  db.exec('DELETE FROM products; DELETE FROM sessions; DELETE FROM creates; DELETE FROM favorites;');
  for (const tenant of ['a', 'b']) {
    const token = tenant === 'a' ? 'editor' : 'reader';
    api.grant({ token, actor: 'person', tenant, write: tenant === 'a' });
    for (const [i, name] of ['Cam', 'Dâu', 'Ổi'].entries()) {
      db.prepare('INSERT INTO products(tenant,id,name,quantity) VALUES (?,?,?,?)')
        .run(tenant, i + 1, tenant === 'a' ? name : 'B · ' + name, tenant === 'a' ? 0 : 42);
    }
  }
  api.grant({ token: 'other-editor', actor: 'person', tenant: 'b', write: true });
}
reset();

createServer(async (req, res) => {
  const send = (status, payload = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
  };
  const url = req.url;
  if (url === '/health') return send(200);
  if (url === '/reset' && req.method === 'POST') { reset(); return send(200); }
  if (url === '/sales-seed' && req.method === 'POST') { seedSales(api, db); return send(200); }
  if (url === '/large' && req.method === 'POST') {
    api.grant({ token: 'large', tenant: 'many', actor: 'reader', write: false });
    db.exec(`
      WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n < 199999)
      INSERT INTO products(tenant, id, name) SELECT 'many', n, printf('SP-%06d', n) FROM seq
    `);
    return send(200);
  }
  if (url === '/simulate-timeout' && req.method === 'POST') { timeout = true; return send(200); }
  if (url === '/fail-star') { failStar = true; return send(200); }
  if (url === '/stats') return send(200, { stockReads, writes });
  if (url === '/publish' && req.method === 'POST') { publicName = 'Cam sành'; return send(200); }
  if (url === '/rename' && req.method === 'POST') { slugVi = 'cam-sanh'; return send(200); }
  if (url === '/withdraw' && req.method === 'POST') { slugVi = null; return send(200); }
  if (url === '/public-stats') return send(200, { publicReads });
  if (url.startsWith('/published/')) {
    if (req.headers.cookie || req.headers.authorization) return send(403);
    const [, , locale, slug] = url.split('/');
    const items = catalog(locale, publicName, locale === 'vi' ? slugVi : 'cam');
    if (!slug) return send(200, items);
    if (locale === 'vi' && slug === 'cam' && slugVi === 'cam-sanh') return send(200, { movedTo: slugVi });
    const item = items.find(row => row.slug === slug);
    if (!item) return send(404);
    publicReads++;
    return send(200, { locale, slug, name: item.name,
      translations: slug === 'dau' ? { vi: 'dau', en: 'dau' } : { vi: slugVi, en: 'cam' },
      description: locale === 'vi' ? 'Trái cây theo mùa' : 'Seasonal fruit' });
  }
  const session = req.headers.authorization?.replace(/^Bearer /, '');
  if (session === 'blocked') return send(403);
  if (session === 'offline') return send(503);
  if (url === '/fail-read' && req.method === 'POST') { failRead = true; return send(200); }
  if (failRead && req.method === 'GET' && /^\/products\/\d+$/.test(url)) {
    failRead = false;
    return send(503);
  }
  if (url === '/fail-save') { failSave = true; return send(200); }
  if (url === '/events-log') return send(200, events);
  if (/^\/products\/99(?:\/|$)/.test(url)) return send(403);
  if (url.endsWith('/stock') && req.method === 'GET') stockReads++;
  if (url.endsWith('/star') && failStar) { failStar = false; return send(503); }
  if (failSave && req.method === 'PUT') { failSave = false; return send(503); }
  if (url === '/history-fail' && req.method === 'POST') { historyFail = true; return send(200); }
  if (url.endsWith('/history') && historyFail) return send(503);
  if (url.startsWith('/sales/')) return api.handle(req, res);
  await api.handle(req, res, ({ status, body }) => {
    if (status === 201 || (status === 200 && req.method === 'PUT' && /^\/products\/\d+$/.test(url))) writes++;
    if (status === 201 && timeout) { timeout = false; return send(504); }
    if (status === 200 && body.scope) body.internal = 'fixture-identity';
    if (status === 200 && body.name) body.cost = 'private-cost';
    if (status === 200 && body.quantity !== undefined) body.private = 'private-cost';
    send(status, body);
  });
}).listen(4322, '127.0.0.1');
