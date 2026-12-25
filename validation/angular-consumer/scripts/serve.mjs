import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/consumer/browser');
if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('Run npm run build before serving production output');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
// Optional loopback integration fixture. No test session or grant reaches generated/src.
const nest = process.argv.includes('--sales-nest');
let sales;
if (process.argv.includes('--sales-fixture')) {
  const { DatabaseSync } = await import('node:sqlite');
  const { productApi } = await import('../../product-api/api.mjs');
  const { seedSales } = await import('../../product-api/sales.fixture.mjs');
  const db = new DatabaseSync(':memory:');
  sales = productApi(db, () => {});
  seedSales(sales, db);
}
http.createServer((req, res) => {
  // Fixed loopback gateway. Mount names are not tenant identities.
  const products = /^\/api\/(?:alpha|beta)(\/products(?:\/[1-9]\d{0,8})?(?:\?[^#]*)?)$/.exec(req.url);
  const productPath = req.url === '/api/permissions' ? '/permissions' : products?.[1];
  if (nest && (productPath || /^\/api\/sales\/(?:directory(?:\?order=[\da-f-]{36})?|[\da-f-]{36})$/.test(req.url))) {
    if (req.method !== 'GET' && (!['PUT', 'POST', 'DELETE'].includes(req.method) || req.headers.origin !== 'http://127.0.0.1:4317')) {
      return res.writeHead(403).end();
    }
    const session = /(?:^|; *)session=([ab]-(?:author|approver|editor|viewer))(?:;|$)/.exec(req.headers.cookie ?? '');
    const headers = { authorization: 'Bearer ' + (session?.[1] ?? 'missing') };
    for (const key of ['content-type', 'x-view-scope', 'if-match', 'idempotency-key']) if (req.headers[key]) headers[key] = req.headers[key];
    const proxy = http.request({
      host: '127.0.0.1', port: 4330, path: productPath ?? req.url.slice(4), method: req.method, headers,
      signal: AbortSignal.timeout(8000),
    }, upstream => {
      res.writeHead(upstream.statusCode, upstream.headers);
      upstream.pipe(res);
    });
    proxy.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(proxy);
    return;
  }
  if (sales && req.url.startsWith('/api/sales/')) {
    req.url = req.url.slice(4);
    const session = /(?:^|; )session=([ab]-(?:author|approver|editor|viewer))(?:;|$)/.exec(req.headers.cookie ?? '');
    req.headers.authorization = 'Bearer ' + (session?.[1] ?? 'missing');
    return sales.handle(req, res);
  }
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname.startsWith('/api/')) { res.writeHead(501); res.end('Tests supply HTTP responses; no backend is bundled.'); return; }
  const file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  const target = fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.extname(pathname) ? null : path.join(root, 'index.html');
  if (!target) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': (types[path.extname(target)] ?? 'application/octet-stream'), 'Cache-Control': 'no-store' });
  fs.createReadStream(target).pipe(res);
}).listen(4317, '127.0.0.1', () => console.log('AOT consumer: http://127.0.0.1:4317'));
