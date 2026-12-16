// Test-only loopback host. Application bundles contain no authentication fixture.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { productApi } from '../../product-api/api.mjs';

const db = new DatabaseSync(':memory:');
const api = productApi(db, () => {});
for (const write of [true, false]) {
  const actor = write ? 'spa-editor' : 'spa-reader';
  api.grant({ actor, tenant: 'demo', write, token: actor });
}
for (const [i, name] of ['Cam', 'Dâu', 'Ổi'].entries()) {
  db.prepare('INSERT INTO products(tenant,id,name) VALUES (?,?,?)').run('demo', i + 1, name);
}
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1:4325');
  if (pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && (req.headers['sec-fetch-site'] !== 'same-origin' || !req.headers['x-view-scope'])) {
      res.writeHead(403).end(); return;
    }
    const token = /(?:^|;\s*)session=([\w.-]+)(?:;|$)/.exec(req.headers.cookie ?? '')?.[1];
    req.headers.authorization = token ? 'Bearer ' + token : '';
    req.url = pathname.slice(4);
    await api.handle(req, res);
    return;
  }
  const isPage = /^\/mdm\/product(?:\/|$)/.test(pathname);
  if (!isPage && !/^\/assets\/[\w-]+\.js$/.test(pathname)) { res.writeHead(404).end(); return; }
  try {
    const bytes = readFileSync(isPage ? 'dist/index.html' : 'dist' + pathname);
    res.writeHead(200, { 'Content-Type': isPage ? 'text/html; charset=utf-8' : 'text/javascript' }).end(bytes);
  } catch { res.writeHead(404).end(); }
}).listen(4325, '127.0.0.1');
