import { test as base, expect, type Route } from '@playwright/test';
import { FilterUtilities } from '@sdcorejs/utils/fns';
import type { PagingReq } from '@sdcorejs/utils/models';

type Product = { version: number; id: string; code: string; name: string; status: 'active' | 'inactive' };
export const permissions = ['LIST', 'DETAIL', 'CREATE', 'UPDATE'].map(action => 'MDM_PRODUCT_C_' + action);
export const product = (id = 'one', mount = 'alpha'): Product => ({ version: 1, id, code: mount.toUpperCase() + '-' + id, name: mount + ' product ' + id, status: 'active' });
export interface Api {
  requests: Array<{ url: URL; method: string; body: unknown; headers: Record<string, string> }>;
  permissions: string[];
  records: Map<string, Product>;
  detail?: (route: Route, id: string, mount: string) => Promise<void>;
  timeoutAfterCreate?: boolean;
  /** Replaces the response of a write that is already stored. */
  afterSave?: (route: Route) => Promise<void>;
  failSave: boolean;
  failList: boolean;
}
export const test = base.extend<{ api: Api; browserErrors: void }>({
  browserErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors, 'Uncaught browser exceptions').toEqual([]);
  }, { auto: true }],
  api: async ({ page }, use) => {
    const intents = new Map<string, Product>();
    const api: Api = { requests: [], permissions: [...permissions], records: new Map(), failSave: false, failList: false };
    await page.route('**/api/**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      const body: unknown = request.postData() ? request.postDataJSON() : undefined;
      api.requests.push({ url, method, body, headers: request.headers() });
      if (url.pathname === '/api/permissions') { await route.fulfill({ json: api.permissions }); return; }
      const [, , mount, resource, id] = url.pathname.split('/');
      if (resource !== 'products') { await route.fulfill({ status: 404 }); return; }
      if (method === 'GET' && id) {
        if (api.detail) { await api.detail(route, id, mount); return; }
        await route.fulfill({ json: api.records.get(mount + '/' + id) ?? product(id, mount) }); return;
      }
      if (method === 'GET') {
        if (api.failList) { await route.fulfill({ status: 503, json: { message: 'list unavailable' } }); return; }
        // Test-only backend for the documented GET wire format; assertions inspect payloads separately.
        const req: PagingReq<Product> = {
          pageNumber: Number(url.searchParams.get('pageNumber') ?? 0),
          pageSize: Number(url.searchParams.get('pageSize') ?? 20),
          filters: JSON.parse(url.searchParams.get('filters') ?? '[]'),
          orders: JSON.parse(url.searchParams.get('orders') ?? '[]'),
        };
        const catalog = new Map<string, Product>();
        for (let i = 1; i <= 65; i++) {
          const row = product(i === 1 ? 'one' : String(i), mount);
          catalog.set(row.id, row);
        }
        for (const [key, row] of api.records) {
          if (key.startsWith(mount + '/')) catalog.set(row.id, row);
        }
        const rows = [...catalog.values()].filter(row => FilterUtilities.match(req.filters ?? [], row));
        rows.sort((a, b) => {
          for (const order of req.orders ?? []) {
            const compared = String(a[order.field]).localeCompare(String(b[order.field]));
            if (compared) return order.direction === 'ASC' ? compared : -compared;
          }
          return 0;
        });
        const start = req.pageNumber! * req.pageSize!;
        await route.fulfill({ json: { items: rows.slice(start, start + req.pageSize!), total: rows.length } }); return;
      }
      if (api.failSave) { await route.fulfill({ status: 503, json: { message: 'test failure' } }); return; }
      const current = id ? api.records.get(mount + '/' + id) ?? product(id, mount) : undefined;
      if (current && request.headers()['if-match'] !== '"' + current.version + '"') {
        await route.fulfill({ status: 412 }); return;
      }
      const key = request.headers()['idempotency-key'];
      if (!id && !key) { await route.fulfill({ status: 400 }); return; }
      const previous = !id && intents.get(mount + '/' + key);
      if (previous) {
        const { code, name, status } = previous;
        await route.fulfill(JSON.stringify({ code, name, status }) === JSON.stringify(body)
          ? { json: previous } : { status: 409, json: { code: 'INTENT' } });
        return;
      }
      const saved = { ...(body as Omit<Product, 'id' | 'version'>),
        version: (current?.version ?? 0) + 1, id: id ?? (intents.size ? 'created-' + intents.size : 'created') };
      api.records.set(mount + '/' + saved.id, saved);
      if (!id) {
        intents.set(mount + '/' + key, saved);
        if (api.timeoutAfterCreate) { await route.fulfill({ status: 504 }); return; }
      }
      if (api.afterSave) { await api.afterSave(route); return; }
      await route.fulfill({ json: saved });
    });
    await use(api);
  },
});
export { expect };
