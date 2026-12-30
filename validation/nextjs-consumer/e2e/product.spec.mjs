import { expect, test } from '@playwright/test';
import { checkProductActions } from '../../primary-action.mjs';
import fs from 'node:fs';
import { createServer } from 'node:http';
import { productFallback } from '../generated/src/gateway/product-fallback.ts';
import path from 'node:path';

const api = 'http://127.0.0.1:4322';
const list = '/mdm/product';
const heading = page => page.getByRole('heading', { level: 1 });
const session = (context, value) => context.addCookies([
  { name: 'session', value, url: 'http://127.0.0.1:4321', httpOnly: true },
]);
const stats = async request => (await request.get(api + '/stats')).json();

test.beforeEach(async ({ request, context }) => {
  await request.post(api + '/reset');
  await session(context, 'editor');
});

test('Product keeps the primary action last on desktop and mobile', async ({ page }) => {
  await checkProductActions(page, expect, { favorite: true });
});

test('HTML without JavaScript includes list and detail, excluding private fields', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await session(context, 'editor');
  const page = await context.newPage();
  const result = await page.goto(list);
  expect(await result.text()).not.toMatch(/private-cost|fixture-identity|Bearer editor/);
  await expect(page.getByRole('link', { name: 'Cam' })).toBeVisible();
  await page.goto(list + '/1');
  await expect(heading(page)).toHaveText('Cam');
  await expect(heading(page)).toBeVisible();
  await context.close();
});

test('SSR pagination and sorting survive reload and back', async ({ page }) => {
  await page.goto(list);
  await page.getByText('Trang sau').click();
  await expect(page).toHaveURL(/page=2&sort=asc/);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Ổi' })).toBeVisible();
  await page.getByText('Tên giảm dần').click();
  await expect(page).toHaveURL(/\?sort=desc$/);
  await expect(page.locator('tbody a')).toHaveText(['Ổi', 'Dâu']);
  await page.goBack();
  await expect(page.locator('tbody a')).toHaveText(['Ổi']);
});

test('SSR reaches the final record across the six-digit page boundary', async ({ page, context, request }) => {
  expect((await request.post(api + '/large')).ok()).toBe(true);
  await session(context, 'large');
  await page.goto(list + '?page=99999');
  await expect(page.locator('tbody a')).toHaveText(['SP-199997', 'SP-199998']);
  await page.getByText('Trang sau').click();
  await expect(page).toHaveURL(/page=100000&sort=asc/);
  await expect(page.locator('tbody a')).toHaveText(['SP-199999']);
  await expect(page.getByText('Trang sau')).toHaveCount(0);
});

test('CSR on demand after hydration, retry and zero quantity at 390px', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (/hydration|did not match/i.test(msg.text())) errors.push(msg.text()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(list + '/1');
  const button = page.getByRole('button', { name: 'Kiểm tra tồn kho' });
  await expect(button).toBeVisible();
  expect((await stats(request)).stockReads).toBe(0);
  await page.route('**/api/product/1/stock', route => route.fulfill({ status: 503 }), { times: 1 });
  await button.click();
  await expect(page.getByRole('status')).toContainText('Không thể tải');
  await page.getByRole('button', { name: 'Thử lại' }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('Còn 0 sản phẩm');
  expect((await stats(request)).stockReads).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('same ID in two sessions has isolated HTML and private JSON', async ({ browser, baseURL, page }) => {
  const other = await browser.newContext({ baseURL });
  await session(other, 'reader');
  const reader = await other.newPage();
  await Promise.all([page.goto(list + '/1'), reader.goto(list + '/1')]);
  await expect(heading(page)).toHaveText('Cam');
  await expect(heading(reader)).toHaveText('B · Cam');
  await expect(reader.getByText('Cập nhật')).toHaveCount(0);
  const stock = await other.request.get('/api/product/1/stock');
  expect((await other.request.get('/api/product/1/stock', { headers: { 'X-View-Scope': 'old' } })).status()).toBe(409);
  expect(stock.headers()['cache-control']).toContain('no-store');
  expect(await stock.json()).toEqual({ quantity: 42 });
  await reader.goto(list + '/1/update');
  await expect(heading(reader)).toContainText('không có quyền');
  await other.close();
});

test('session, record-level permission and not found are distinct', async ({ page, context }) => {
  await context.clearCookies();
  await page.goto(list);
  await expect(heading(page)).toHaveText('Vui lòng đăng nhập');
  expect((await context.request.get('/api/product/1/stock')).status()).toBe(401);
  await session(context, 'editor');
  await page.goto(list + '/99');
  await expect(heading(page)).toContainText('không có quyền');
  expect((await context.request.get('/api/product/99/stock')).status()).toBe(403);
  for (const id of ['abc', '777']) {
    await page.goto(list + '/' + id);
    await expect(heading(page)).toHaveText('Không tìm thấy sản phẩm');
    expect((await context.request.get('/api/product/' + id + '/stock')).status()).toBe(404);
  }
});

test('unexpected API error renders the segment boundary and can recover', async ({ context, page }) => {
  await session(context, 'offline');
  await page.goto(list);
  await expect(heading(page)).toHaveText('Không thể tải sản phẩm');
  await session(context, 'editor');
  await page.getByText('Tải lại').click();
  await expect(heading(page)).toHaveText('Danh sách sản phẩm');
});

test('create validates on server then redirects to the assigned ID', async ({ page, request }) => {
  await page.goto(list + '/create');
  const field = page.getByLabel('Tên sản phẩm');
  await field.fill('   ');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('1 đến 80');
  await field.fill('Mận');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/product\/4$/);
  await expect(heading(page)).toHaveText('Mận');
  expect((await stats(request)).writes).toBe(1);
});

test('save failure preserves draft, success refreshes detail and list', async ({ page, request }) => {
  await page.goto(list);
  await page.getByText('Cam').click();
  await page.getByText('Cập nhật').click();
  const field = page.getByLabel('Tên sản phẩm');
  await expect(field).toHaveValue('Cam');
  await request.post(api + '/fail-save');
  await field.fill('Fail');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('Chưa xác nhận');
  await expect(field).toHaveValue('Fail');
  await field.fill('Bơ');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(heading(page)).toHaveText('Bơ');
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).click();
  await expect(page.locator('tbody a')).toContainText(['Bơ']);
  expect((await stats(request)).writes).toBe(1);
});

test('action checks current session even after editor opened the form', async ({ page, context, request }) => {
  await page.goto(list + '/1/update');
  const field = page.getByLabel('Tên sản phẩm');
  await field.fill('Draft');
  await session(context, 'reader');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('không có quyền lưu');
  await expect(field).toHaveValue('Draft');
  expect((await stats(request)).writes).toBe(0);
});

test('browser chunks omit private API configuration and fixtures', () => {
  const root = 'generated/.next/static';
  const chunks = fs.readdirSync(root, { recursive: true }).filter(file => file.endsWith('.js'));
  expect(chunks.length).toBeGreaterThan(0);
  for (const file of chunks) {
    const code = fs.readFileSync(path.join(root, file), 'utf8');
    expect(code, file).not.toMatch(/PRODUCT_API_ORIGIN|private-cost|fixture-identity|127\.0\.0\.1:4322/);
  }
});

test('ambiguous create is replayed once across navigation', async ({ page, request }) => {
  await page.goto(list + '/create');
  const field = page.getByLabel('Tên sản phẩm');
  await field.fill('Bơ');
  await request.post(api + '/simulate-timeout');
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.click();
  await expect(page.locator('form').getByRole('alert')).toContainText('Chưa xác nhận');
  expect((await stats(request)).writes).toBe(1);
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).click();
  await page.waitForURL('**' + list);
  await page.getByRole('link', { name: 'Tạo sản phẩm', exact: true }).click();
  await expect(field).toHaveValue('Bơ');
  await save.click();
  await expect(page).toHaveURL(/product\/4$/);
  expect((await stats(request)).writes).toBe(1);
  await page.goto(list + '/create');
  await expect(field).toHaveValue('');
});

test('two editors cannot overwrite a newer version', async ({ page, context, request }) => {
  const other = await context.newPage();
  await Promise.all([page, other].map(p => p.goto(list + '/1/update')));
  await other.getByLabel('Tên sản phẩm').fill('Táo');
  await page.getByLabel('Tên sản phẩm').fill('Bưởi');
  const save = p => p.getByRole('button', { name: 'Lưu', exact: true }).click();
  await save(page);
  await expect(heading(page)).toHaveText('Bưởi');
  await save(other);
  await expect(other.locator('form').getByRole('alert')).toContainText('đã thay đổi');
  await expect(other.getByLabel('Tên sản phẩm')).toHaveValue('Táo');
  await expect(other.getByText('Phiên bản mới nhất: Bưởi')).toBeVisible();
  await expect(other.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled();
  await other.getByText('Bỏ bản nháp và tải phiên bản mới').click();
  await expect(other.getByLabel('Tên sản phẩm')).toHaveValue('Bưởi');
  expect((await stats(request)).writes).toBe(1);
});

test('Back after identity switch rechecks the active session and discards stale draft', async ({ page, context }) => {
  await page.goto(list + '/1');
  await page.getByText('Cập nhật').click();
  await page.getByLabel('Tên sản phẩm').fill('Bí mật');
  await session(context, 'reader');
  await page.goBack();
  await expect(heading(page)).toHaveText('B · Cam');
  await expect(page.getByText('Cập nhật')).toHaveCount(0);
  await page.getByText('Kiểm tra tồn kho').click();
  await expect(page.getByRole('status')).toHaveText('Còn 42 sản phẩm');
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('product:')))).toEqual([]);
});

test('returning to the tab rechecks the session without taking focus or the draft', async ({ page }) => {
  await page.goto(list + '/1/update');
  const name = page.getByLabel('Tên sản phẩm');
  await expect(name).toHaveValue('Cam');
  const returnToTab = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const checks = [];
  let answer = async route => route.continue();
  await page.route('**/api/session', route => { checks.push(route); return answer(route); });

  // The answer is slow: the form stays usable while the check is pending.
  let release;
  const held = new Promise(resolve => { release = resolve; });
  answer = async route => { await held; await route.continue(); };
  await name.focus();
  await returnToTab();
  await expect.poll(() => checks.length).toBe(1);
  await page.keyboard.press('End');
  await page.keyboard.type(' sành');
  await expect(name).toHaveValue('Cam sành');
  await expect(name).toBeFocused();
  release();

  // The check fails: keep the draft, then retry in place instead of reloading the document.
  answer = route => route.abort();
  await returnToTab();
  const retry = page.getByRole('button', { name: 'Kiểm tra lại phiên' });
  await expect(retry).toBeVisible();
  await expect(name).toHaveValue('Cam sành');
  await page.evaluate(() => { window.sameDocument = true; });
  answer = route => route.continue();
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(name).toHaveValue('Cam sành');
  expect(await page.evaluate(() => window.sameDocument)).toBe(true);
});

test('a restored route stays covered until the session is confirmed', async ({ page, context }) => {
  await page.goto(list + '/1');
  await page.getByText('Cập nhật').click();
  await expect(page.getByLabel('Tên sản phẩm')).toBeVisible();
  await session(context, 'reader');
  let down = true;
  await page.route('**/api/session', route => down ? route.abort() : route.continue());
  await page.goBack();
  const retry = page.getByRole('button', { name: 'Kiểm tra lại phiên' });
  await expect(retry).toBeVisible();
  // The cached route belongs to the previous account, so nothing private may show yet.
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
  await expect(page.getByText('Đăng xuất')).toBeHidden();
  down = false;
  await retry.click();
  await expect(heading(page)).toHaveText('B · Cam');
});

test('logout revokes the session in other tabs', async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page, other].map(p => p.goto(list + '/1')));
  await expect(other.getByText('Đăng xuất')).toBeVisible();
  await page.getByText('Đăng xuất').click();
  for (const tab of [page, other]) await expect(heading(tab)).toHaveText('Vui lòng đăng nhập');
  await expect(page).toHaveURL('/access');
  expect((await context.request.get('/api/session')).status()).toBe(401);
});

test('page beyond total redirects to the last page and preserves sort', async ({ page }) => {
  await page.goto(list + '?page=100000&sort=desc');
  await expect(page).toHaveURL(/page=2&sort=desc/);
  await expect(page.locator('tbody a')).toHaveText(['Cam']);
});

test('update form also renders without hydration', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await session(context, 'editor');
  const page = await context.newPage();
  await page.goto(list + '/1/update');
  await expect(page.getByLabel('Tên sản phẩm')).toBeVisible();
  await context.close();
});

test('server table reflects GET filters and ignores late client previews', async ({ page }) => {
  await page.goto(list + '?sort=desc&page=2');
  const search = page.getByRole('searchbox');
  const status = page.getByRole('search').getByRole('status');
  const delayed = Promise.withResolvers();
  await page.route('**/api/product/preview?q=old', async route => {
    await delayed.promise;
    await route.fulfill({ json: { total: 99 } });
  });
  const first = page.waitForRequest('**/api/product/preview?q=old');
  await search.fill('old');
  await first;
  await search.fill('Cam');
  await expect(status).toHaveText('Tìm thấy 1 sản phẩm');
  delayed.resolve();
  await expect(status).toHaveText('Tìm thấy 1 sản phẩm');
  await search.press('Enter');
  await expect(page).toHaveURL(/sort=desc&q=Cam$/);
  await expect(page.locator('tbody a')).toHaveText(['Cam']);
  await page.reload();
  await expect(search).toHaveValue('Cam');
  await page.getByText('Tên tăng dần').click();
  await expect(page).toHaveURL(/sort=asc&q=Cam$/);
  await expect(page.locator('tbody a')).toHaveText(['Cam']);
  await search.fill('xyz');
  await expect(status).toHaveText('Tìm thấy 0 sản phẩm');
});

test('favorite is optimistic, rolls back on error and survives reload on success', async ({ page, request }) => {
  await page.goto(list + '/1');
  const star = page.getByRole('button', { name: 'Yêu thích' });
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await request.post(api + '/fail-star');
  const release = Promise.withResolvers();
  await page.route('**/mdm/product/1', async route => {
    if (route.request().method() === 'POST') await release.promise;
    await route.continue();
  });
  await star.click();
  await expect(star).toBeDisabled();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  release.resolve();
  await expect(page.getByText(/Chưa xác nhận được yêu thích/)).toBeVisible();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toBeEnabled();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
});

test('live stock isolates tenant streams, closes subscriptions and rejects stale scopes', async ({ page, context, request }) => {
  const setStock = (session, quantity) => request.put(api + '/products/1/stock', {
    data: { quantity }, headers: { authorization: 'Bearer ' + session },
  });
  expect((await context.request.get('/api/product/1/live?scope=previous')).status()).toBe(409);
  await page.goto(list + '/1');
  const seen = [];
  await page.exposeFunction('recordStock', n => seen.push(n));
  await page.evaluate(() => {
    const area = document.querySelector('[aria-label="Tồn kho trực tiếp"]');
    new MutationObserver(() => window.recordStock(area.textContent)).observe(area, {
      childList: true, subtree: true, characterData: true,
    });
  });
  await page.getByText('Theo dõi tồn kho').click();
  const live = page.getByLabel('Tồn kho trực tiếp');
  await expect(live).toContainText('Tồn kho trực tiếp: 0');
  expect((await setStock('other-editor', 987)).status()).toBe(200);
  expect((await setStock('editor', 7)).status()).toBe(200);
  await expect(live).toContainText('Tồn kho trực tiếp: 7');
  expect(seen.join(' ')).not.toContain('987');
  await page.getByText('Dừng theo dõi').click();
  await expect(live).not.toContainText('trực tiếp: 7');
  await expect.poll(async () => (await (await request.get(api + '/events-log')).json())
    .some(event => event.route === '/products/:id/events')).toBe(true);
  expect((await setStock('editor', 8)).status()).toBe(200);
  await page.getByText('Theo dõi tồn kho').click();
  await expect(live).toContainText('Tồn kho trực tiếp: 8');
});

test('a stream that ends on schedule reconnects silently, a lost one is reported', async ({ page }) => {
  let up = true;
  let opened = 0;
  await page.route('**/api/product/1/live?*', route => {
    opened++;
    return up ? route.fulfill({ contentType: 'text/event-stream', body: 'retry: 100\ndata: {"quantity":7}\n\n' }) : route.abort();
  });
  await page.goto(list + '/1');
  const live = page.getByLabel('Tồn kho trực tiếp');
  const seen = [];
  await page.exposeFunction('recordText', text => seen.push(text));
  await live.evaluate(area => new MutationObserver(() => window.recordText(area.textContent))
    .observe(area, { childList: true, subtree: true, characterData: true }));
  await page.getByText('Theo dõi tồn kho').click();
  await expect(live).toContainText('Tồn kho trực tiếp: 7');
  await expect.poll(() => opened).toBeGreaterThan(3);
  expect(seen.join(' ')).not.toContain('Mất kết nối');
  up = false;
  await expect(live).toContainText('Mất kết nối tồn kho', { timeout: 10000 });
});

test('resolve dirty draft before logout, with no prompt after revocation', async ({ page, context }) => {
  await page.goto(list + '/1/update');
  const name = page.getByLabel('Tên sản phẩm');
  await name.fill('Draft');
  const dialogs = [];
  page.on('dialog', async dialog => {
    dialogs.push(dialog.type());
    if (dialogs.length === 1) await dialog.dismiss();
    else await dialog.accept();
  });
  const logout = page.getByText('Đăng xuất');
  await logout.click();
  await expect(name).toHaveValue('Draft');
  expect((await context.request.get('/api/session')).status()).toBe(200);
  await logout.click();
  await expect(heading(page)).toHaveText('Vui lòng đăng nhập');
  expect(dialogs).toEqual(['confirm', 'confirm']);
  expect((await context.request.get('/api/session')).status()).toBe(401);
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('product:')))).toEqual([]);
});

test('the optional HTTP gateway keeps a visible 404 for direct links without JS', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  await session(ctx, 'editor');
  const gateway = createServer(async (req, res) => {
    try {
      if (!req.url.startsWith(list + '/')) return res.writeHead(404).end();
      const request = new Request(baseURL + req.url, {
        headers: { cookie: req.headers.cookie ?? '', accept: req.headers.accept ?? '' },
      });
      const upstream = await fetch(request, { redirect: 'manual' });
      const response = await productFallback(request, upstream);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch { res.writeHead(502).end(); }
  });
  await new Promise(resolve => gateway.listen(0, '127.0.0.1', resolve));
  try {
    const page = await ctx.newPage();
    const origin = 'http://127.0.0.1:' + gateway.address().port;
    for (const suffix of ['/777', '/777/update']) {
      const response = await page.goto(origin + list + suffix);
      expect(response.status()).toBe(404);
      expect(response.headers()['cache-control']).toContain('no-store');
      expect(response.headers()['x-robots-tag']).toBe('noindex');
      await expect(heading(page)).toHaveText('Không tìm thấy sản phẩm');
      await expect(heading(page)).toBeVisible();
      await expect(page.getByRole('link', { name: 'Sản phẩm' })).toHaveAttribute('href', list);
    }
  } finally {
    await ctx.close();
    await new Promise(resolve => gateway.close(resolve));
  }
});

test('the gateway passes through RSC, API, actions, redirects and other statuses', async ({ baseURL }) => {
  const path = list + '/777';
  for (const [url, status, options, type = 'text/html'] of [
    [path, 404, { headers: { rsc: '1' } }],
    ['/api/product/777/stock', 404, {}],
    [path, 404, {}, 'application/json'],
    [path, 404, { method: 'POST' }],
    ...[200, 307, 403, 503].map(code => [path, code, {}]),
  ]) {
    const request = new Request(baseURL + url, options);
    request.headers.set('accept', 'text/html');
    const response = new Response('unchanged', { status, headers: { 'content-type': type } });
    expect(await productFallback(request, response)).toBe(response);
    expect(await response.text()).toBe('unchanged');
  }
});

test('a failed comparison after 412 keeps the lock and provides a read-only way to compare', async ({ page, request }) => {
  await page.goto(list + '/1/update');
  const name = page.getByLabel('Tên sản phẩm');
  await name.fill('Draft');
  const updated = await request.put(api + '/products/1', {
    data: { name: 'Changed' }, headers: { authorization: 'Bearer editor', 'If-Match': '"1"' },
  });
  expect(updated.status()).toBe(200);
  await request.post(api + '/fail-read');
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.click();
  const link = page.getByRole('link', { name: 'Đối chiếu ở tab mới' });
  await expect(link).toBeVisible();
  await expect(save).toBeDisabled();
  const tab = page.context().waitForEvent('page');
  await link.click();
  const current = await tab;
  await expect(heading(current)).toHaveText('Changed');
  await current.close();
  await expect(name).toHaveValue('Draft');
  await expect(save).toBeDisabled();
  const events = await (await request.get(api + '/events-log')).json();
  expect(events.filter(e => e.method === 'PUT').map(e => e.status)).toEqual([200, 412]);
});

test.describe('server-rendered form recovery', () => {
  test.use({ javaScriptEnabled: false });
  test('replays one intent after a lost create response without JS', async ({ page, request }) => {
    await page.goto(list + '/create');
    const key = page.locator('[name=intent]');
    const initial = await key.inputValue();
    const save = page.getByRole('button', { name: 'Lưu', exact: true });
    await page.getByLabel('Tên sản phẩm').fill('Mận');
    await request.post(api + '/simulate-timeout');
    await save.click();
    await expect(page.locator('form [role=alert]')).toContainText('Chưa xác nhận');
    await expect(key).toHaveValue(initial);
    await expect(page.getByLabel('Tên sản phẩm')).toHaveValue('Mận');
    await save.click();
    await expect(page.getByText('Xem sản phẩm đã lưu')).toHaveAttribute('href', list + '/4');
    expect((await stats(request)).writes).toBe(1);
  });

  test('412 shows both names until the editor explicitly reloads without JS', async ({ page, request }) => {
    await page.goto(list + '/1/update');
    const field = page.getByLabel('Tên sản phẩm');
    await field.fill('Local');
    expect((await request.put(api + '/products/1', { data: { name: 'Remote' },
      headers: { Authorization: 'Bearer editor', 'If-Match': '"1"' } })).status()).toBe(200);
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(field).toHaveValue('Local');
    await expect(page.getByText('Phiên bản mới nhất: Remote')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled();
    await page.getByRole('link', { name: 'Tải lại sau khi sao chép bản nháp' }).click({ timeout: 4000 });
    await expect(field).toHaveValue('Remote');
    expect((await stats(request)).writes).toBe(1);
  });
});

test('a previous version draft is compared explicitly within the same record', async ({ page, request }) => {
  await page.goto(list + '/1/update');
  const field = page.getByLabel('Tên sản phẩm');
  await field.fill('Local');
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).click();
  await expect(page.locator('tbody a').first()).toBeVisible();
  await request.put(api + '/products/1', { data: { name: 'Remote' },
    headers: { Authorization: 'Bearer editor', 'If-Match': '"1"' } });
  await page.goto(list + '/1/update');
  await expect(field).toHaveValue('Remote');
  await expect(page.getByText('Bản nháp v1 · Local')).toBeVisible();
  await page.getByText('Dùng tên từ bản nháp v1').click();
  await expect(field).toHaveValue('Local');
  await page.getByText('Xóa bản nháp v1').click();
  await expect(page.getByText('Bản nháp v1 · Local')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(heading(page)).toHaveText('Local');
});

test('one authenticated read during SSR and a count-only preview', async ({ page, request }) => {
  const routes = async () => (await (await request.get(api + '/events-log')).json()).map(e => e.route);
  await page.goto(list);
  await expect.poll(routes).toEqual(['/products/search', '/session']);
  await page.getByRole('searchbox').fill('Cam');
  await expect(page.getByRole('search').getByRole('status')).toHaveText('Tìm thấy 1 sản phẩm');
  expect(await routes()).toEqual(['/products/search', '/session', '/session', '/products/count']);
});

test('the fallback has locale-specific static catalog recovery links', async ({ baseURL }) => {
  for (const locale of ['vi', 'en']) {
    const url = '/' + locale + '/catalog';
    const response = await productFallback(new Request(baseURL + url + '/missing', {
      headers: { accept: 'text/html' },
    }), new Response('', { status: 404, headers: { 'content-type': 'text/html' } }));
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('href="' + url + '"');
  }
});
