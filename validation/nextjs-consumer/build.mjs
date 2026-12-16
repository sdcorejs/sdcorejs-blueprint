import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { catalog } from './e2e/catalog-data.mjs';

// Local build fixture only. Real deployments set both origins at build and runtime.
const env = { ...process.env, SITE_ORIGIN: process.env.SITE_ORIGIN ?? 'http://127.0.0.1:4321' };
const cms = createServer((req, res) => {
  const match = /^\/published\/(vi|en)$/.exec(req.url);
  if (!match || req.headers.cookie || req.headers.authorization) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(catalog(match[1])));
});
if (!env.CATALOG_API_ORIGIN) {
  cms.listen(0, '127.0.0.1');
  await once(cms, 'listening');
  env.CATALOG_API_ORIGIN = 'http://127.0.0.1:' + cms.address().port;
}
try {
  const build = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'build', 'generated', '--webpack'], {
    stdio: 'inherit', env,
  });
  const [status] = await once(build, 'exit');
  process.exitCode = status ?? 1;
} finally {
  if (cms.listening) cms.close();
}
