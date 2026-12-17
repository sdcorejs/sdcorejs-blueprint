import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { productApi } from './api.mjs';

if (!process.env.PRODUCT_DB) throw new Error('Set PRODUCT_DB to a writable SQLite path outside the repository');
const port = Number(process.env.PRODUCT_PORT ?? 4323);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PRODUCT_PORT');
const db = new DatabaseSync(process.env.PRODUCT_DB);
db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
const api = productApi(db);
const server = createServer(api.handle);
server.listen(port, '127.0.0.1', () => process.send?.({ port: server.address().port }));
function stop() {
  server.close(() => { db.close(); process.disconnect?.(); });
  server.closeAllConnections();
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
