// Loopback-only upstream. Test identities and control routes never enter generated/src.
import { createServer } from 'node:http';

let catalogs;
let stockReads;
let writes;
function reset() {
  catalogs = new Map(['editor', 'reader'].map(session => [
    session, ['Cam', 'Dâu', 'Ổi'].map((name, i) => ({
      id: String(i + 1), name: session === 'reader' ? 'B · ' + name : name, cost: 'private-cost',
    })),
  ]));
  stockReads = 0;
  writes = 0;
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
  if (url === '/stats') return send(200, { stockReads, writes });
  const session = req.headers.authorization?.replace(/^Bearer /, '');
  if (session === 'blocked') return send(403);
  if (session === 'offline') return send(503);
  const catalog = catalogs.get(session);
  if (!catalog) return send(401);
  const write = session === 'editor';
  if (url === '/session') return send(200, { read: true, write, internal: 'fixture-identity' });
  let body = '';
  for await (const chunk of req) body += chunk;
  const data = body ? JSON.parse(body) : {};
  if (url === '/products/search' && req.method === 'POST') {
    const { pageNumber, pageSize, orders } = data;
    const start = pageNumber * pageSize;
    const items = [...catalog].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    if (orders[0].direction === 'DESC') items.reverse();
    return send(200, { items: items.slice(start, start + pageSize), total: items.length });
  }
  const [, , id, resource] = url.split('/');
  if (id === '99') return send(403);
  const product = catalog.find(p => p.id === id);
  if (id && !product) return send(404);
  if (req.method === 'GET' && resource === 'stock') {
    stockReads++;
    return send(200, { quantity: session === 'reader' ? 42 : 0, private: 'private-cost' });
  }
  if (req.method === 'GET') return send(200, product);
  if (!write) return send(403);
  if (data.name === 'Fail') return send(503);
  if (req.method === 'POST' && url === '/products') {
    const created = { id: String(catalog.length + 1), name: data.name };
    catalog.push(created);
    writes++;
    return send(201, created);
  }
  if (req.method === 'PUT' && product) {
    product.name = data.name;
    writes++;
    return send(200, product);
  }
  return send(405);
}).listen(4322, '127.0.0.1');
