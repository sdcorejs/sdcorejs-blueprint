import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { productApi } from './api.mjs';

if (!process.env.PRODUCT_DB) throw new Error('Set PRODUCT_DB to a writable SQLite path outside the repository');
const api = productApi(new DatabaseSync(process.env.PRODUCT_DB));
createServer(api.handle).listen(4323, '127.0.0.1');
