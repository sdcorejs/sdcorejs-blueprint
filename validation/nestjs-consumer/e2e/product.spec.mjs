import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { test, expect, devices } from '@playwright/test';
import { start } from '../test/fixture.mjs';

const next = 'http://127.0.0.1:4321/mdm/product';
const angular = 'http://127.0.0.1:4317/alpha/product';
let api;
test.beforeAll(async () => { api = await start(4330); });
test.afterAll(async () => { await api?.shutdown(); });

async function open(context, role) {
  await context.addCookies([{ name: 'session', value: role, url: new URL(next).origin, httpOnly: true, sameSite: 'Lax' }]);
}

const save = page => page.getByRole('button', { name: 'Lưu', exact: true }).click();
const name = page => page.getByRole('textbox', { name: 'Tên sản phẩm' });
const archive = page => page.getByRole('button', { name: 'Xóa sản phẩm', exact: true }).click();

test('Angular creates → Next.js SSR edits → Angular finds by code and archives', async ({ page, context }) => {
  await open(context, 'a-editor');
  await page.goto(angular + '/create');
  await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('SP-071');
  await name(page).fill('Thanh long');
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Ngừng hoạt động' }).click();
  await save(page);
  await expect(page).toHaveURL(/product\/\d+$/);
  const id = page.url().split('/').at(-1);
  const initial = await page.goto(next + '?q=Thanh');
  expect(await initial.text()).toContain('Thanh long');
  await page.getByRole('link', { name: 'Thanh long' }).click();
  await page.getByRole('link', { name: 'Cập nhật' }).click();
  await name(page).fill('Thanh long đỏ');
  await save(page);
  await expect(page.locator('h1')).toHaveText('Thanh long đỏ');
  const item = await (await api.call('a-editor', '/products/' + id)).json();
  expect(item).toMatchObject({ code: 'SP-071', status: 'inactive', name: 'Thanh long đỏ', version: 2 });
  await page.goto(angular);
  const search = page.getByRole('textbox', { name: 'Tìm kiếm', exact: true });
  await search.fill('SP-071');
  await search.press('Enter');
  const link = page.locator('sd-table').getByRole('link', { name: 'SP-071' });
  await expect(link).toBeVisible();
  await expect(page.locator('sd-table')).not.toContainText('BUOI');
  await link.click();
  await expect(page.locator('detail')).toContainText('Thanh long đỏ');
  page.once('dialog', dialog => dialog.accept());
  await archive(page);
  await expect(page).toHaveURL(angular);
  await page.goto(next + '?q=Thanh');
  await expect(page.getByText('Không có sản phẩm')).toBeVisible();
  const events = await api.db.query(`SELECT type,"userId","toData"->>'version' AS version
    FROM "action-history" WHERE "tenantCode"='a' AND "table"='mdm_products' AND "tableId"=$1
    ORDER BY ("toData"->>'version')::int`, [id]);
  expect(events).toEqual([
    { type: 'CREATE', userId: 'editor', version: '1' },
    { type: 'UPDATE', userId: 'editor', version: '2' },
    { type: 'SOFT_DELETE', userId: 'editor', version: '3' },
  ]);
  expect((await api.call('a-editor', '/products/' + id)).status).toBe(404);
});

test('Next.js creates → Angular edits → stale delete rejected → Next.js reloads and archives', async ({ page, context }) => {
  await open(context, 'b-editor');
  await page.goto(next + '/create');
  await name(page).fill('Mận tím');
  await save(page);
  await expect(page).toHaveURL(/product\/\d+$/);
  const id = page.url().split('/').at(-1);
  await expect(page.locator('h1')).toHaveText('Mận tím');
  const other = await context.newPage();
  await other.goto(angular + '/' + id + '/update');
  await expect(other.getByRole('textbox', { name: 'Mã sản phẩm' })).toHaveValue('AUTO-' + id);
  await name(other).fill('Mận Hà Nội');
  await save(other);
  await expect(other.locator('detail')).toContainText('Mận Hà Nội');
  for (const stale of [true, false]) {
    await page.getByLabel('Xác nhận xóa sản phẩm').check();
    await archive(page);
    if (stale) {
      await expect(page.getByText('Sản phẩm đã thay đổi. Mở lại để đối chiếu.')).toBeVisible();
      await page.reload();
      await expect(page.locator('h1')).toHaveText('Mận Hà Nội');
    }
  }
  await expect(page).toHaveURL(next);
  await other.goto(angular);
  await expect(other.locator('sd-table')).toContainText('TAO');
  await expect(other.locator('sd-table')).not.toContainText('AUTO-' + id);
  const [row] = await api.db.query('SELECT code,version,archived_at FROM mdm_products WHERE tenant=$1 AND id=$2', ['b', id]);
  expect(row.version).toBe(3);
  expect(row.archived_at).not.toBeNull();
});

test('reader can watch stock but cannot edit or archive in either UI', async ({ page, context }) => {
  await open(context, 'b-viewer');
  await page.goto(next + '/101');
  await expect(page.locator('h1')).toHaveText('Táo');
  await expect(page.getByText('Xóa sản phẩm', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Cập nhật', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Theo dõi tồn kho' }).click();
  await expect(page.getByText('Tồn kho trực tiếp: 9')).toBeVisible();
  await page.getByRole('button', { name: 'Dừng theo dõi' }).click();
  await page.goto(angular + '/101');
  await expect(page.locator('detail')).toContainText('Táo');
  await expect(page.getByText('Xóa sản phẩm', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Cập nhật', { exact: true })).toHaveCount(0);
});

test('Angular create explains a taken code and a changed session', async ({ page, context }) => {
  await open(context, 'b-editor');
  await page.goto(angular + '/create');
  const code = page.getByRole('textbox', { name: 'Mã sản phẩm' });
  const alert = page.getByRole('alert');
  await code.fill('tao');
  await name(page).fill('Táo xanh');
  await save(page);
  await expect(alert).toContainText('Nhập mã khác');
  await code.fill('SP-409');
  await api.db.query("UPDATE app_sessions SET scope=gen_random_uuid() WHERE tenant='b' AND actor='editor'");
  // SdButton ignores a second click within 300 ms. A stale session never stores, so clicking again is safe.
  await expect(async () => {
    await save(page);
    await expect(alert).toContainText('tải lại trang', { timeout: 2000 });
  }).toPass();
  await expect(name(page)).toHaveValue('Táo xanh');
  page.once('dialog', dialog => dialog.accept());
  await page.reload();
  await code.fill('SP-409');
  await name(page).fill('Táo xanh');
  await save(page);
  await expect(page).toHaveURL(/product\/\d+$/);
  const rows = await api.db.query("SELECT name FROM mdm_products WHERE tenant='b' AND code='SP-409'");
  expect(rows).toEqual([{ name: 'Táo xanh' }]);
});

test('Angular update asks for a reload after the session changed, then saves', async ({ page, context }) => {
  await open(context, 'b-editor');
  await page.goto(angular + '/101/update');
  await expect(name(page)).toHaveValue('Táo');
  await name(page).fill('Táo Mỹ');
  await api.db.query("UPDATE app_sessions SET scope=gen_random_uuid() WHERE tenant='b' AND actor='editor'");
  const stored = () => api.db.query("SELECT name,version FROM mdm_products WHERE tenant='b' AND id=101");
  const before = await stored();
  await save(page);
  await expect(page.getByRole('alert')).toContainText('tải lại trang');
  await expect(name(page)).toHaveValue('Táo Mỹ');
  expect(await stored()).toEqual(before);
  page.once('dialog', dialog => dialog.accept());
  await page.reload();
  await expect(name(page)).toHaveValue('Táo');
  await name(page).fill('Táo Mỹ');
  await save(page);
  await expect(page.locator('detail')).toContainText('Táo Mỹ');
  expect(await stored()).toEqual([{ name: 'Táo Mỹ', version: before[0].version + 1 }]);
});

const scenarios = [
  { id: 'put409', change: 'before-put', expected: ['PUT 409'] },
  { id: 'compare', expected: ['PUT 412', 'GET 200'] },
  { id: 'retry503', temporary: 503, expected: ['PUT 412', 'GET 503', 'GET 200'] },
  { id: 'offline', temporary: 'network', expected: ['PUT 412', 'GET network', 'GET 200'] },
  { id: 'get409', change: 'before-get', expected: ['PUT 412', 'GET 409'] },
  { id: 'retry409', temporary: 503, change: 'before-retry', expected: ['PUT 412', 'GET 503', 'GET 409'] },
];
const changeSession = () => api.db.query("UPDATE app_sessions SET scope=gen_random_uuid() WHERE tenant='a' AND actor='editor'");
const stored = () => api.db.query("SELECT name,version FROM mdm_products WHERE tenant='a' AND id=101");

async function activate(button) {
  await expect(button).toBeEnabled();
  await button.focus();
  await expect(button).toBeFocused();
  await button.press('Enter');
}

for (const device of ['Desktop Chrome', 'Pixel 7']) {
  test.describe(device, () => {
    const { defaultBrowserType, ...emulation } = devices[device];
    test.use(emulation);
    for (const { id, change, temporary, expected } of scenarios) {
      test('Product 101 ' + id, async ({ page, context }, info) => {
        await api.db.query("UPDATE mdm_products SET name='Táo', version=1 WHERE tenant='a' AND id=101");
        await open(context, 'a-editor');
        const endpoint = '**/api/alpha/products/101';
        const initial = page.waitForRequest(endpoint);
        await page.goto(angular + '/101/update');
        await expect(name(page)).toHaveValue('Táo');
        const original = (await initial).headers()['x-view-scope'];
        expect(Boolean(original)).toBe(true);
        const submit = page.getByRole('button', { name: 'Lưu', exact: true });
        const retry = page.getByRole('button', { name: 'Thử tải lại phiên bản mới' });
        const accept = page.getByRole('button', { name: 'Bỏ bản nháp và dùng phiên bản mới' });
        const alert = page.getByRole('alert');
        const requests = new Map();
        const states = [];
        let permissionReads = 0;
        // Record status, numeric If-Match and scope equality only. Never store headers or cookies.
        page.on('request', request => {
          const path = new URL(request.url()).pathname;
          if (path === '/api/permissions') permissionReads++;
          if (path !== '/api/alpha/products/101') return;
          const headers = request.headers();
          requests.set(request, {
            method: request.method(), status: 'pending',
            ifMatch: headers['if-match']?.match(/^"(\d+)"$/)?.[1],
            scope: !headers['x-view-scope'] ? 'missing' : headers['x-view-scope'] === original ? 'original' : 'changed',
          });
        });
        page.on('response', response => {
          const entry = requests.get(response.request());
          if (entry) entry.status = response.status();
        });
        page.on('requestfailed', request => {
          const entry = requests.get(request);
          if (entry) {
            entry.failure = request.failure()?.errorText;
            if (entry.status === 'pending') entry.status = 'network';
          }
        });
        const sequence = () => Array.from(requests.values(), r => r.method + ' ' + r.status);
        const capture = async step => {
          const state = {
            step, viewport: page.viewportSize(), permissionReads, http: Array.from(requests.values()), db: await stored(),
            form: await name(page).count() ? await name(page).inputValue() : null,
            saveEnabled: await submit.count() ? await submit.isEnabled() : null,
            retryVisible: await retry.isVisible(), alert: await alert.allTextContents(),
            focus: await page.evaluate(() => document.activeElement.tagName),
            dom: await page.locator('body').ariaSnapshot(),
          };
          states.push(state);
          await page.screenshot({ path: info.outputPath(step + '.png'), fullPage: true });
          await writeFile(info.outputPath('product.json'), JSON.stringify({ device, id, states }, null, 2));
        };
        await name(page).fill('Táo xanh');
        await capture('draft');
        const direct = change === 'before-put';
        if (direct) await changeSession();
        else await api.db.query("UPDATE mdm_products SET name='Táo đỏ', version=version+1 WHERE tenant='a' AND id=101");
        // Hold only the first comparison read. All 409/412 responses come through the gateway.
        let reads = 0;
        if (temporary || change === 'before-get') await page.route(endpoint, async route => {
          if (route.request().method() === 'GET' && ++reads === 1) {
            if (change === 'before-get') await changeSession();
            if (temporary === 503) return route.fulfill({ status: 503 });
            if (temporary === 'network') return route.abort('connectionreset');
          }
          await route.continue();
        });
        await activate(submit);
        if (temporary) {
          await expect(alert).toContainText('Chưa tải được phiên bản mới');
          await expect(name(page)).toHaveValue('Táo xanh');
          await expect(submit).toBeDisabled();
          await expect(retry).toBeEnabled();
          expect(sequence()).toEqual(expected.slice(0, 2));
          await capture('temporary');
          if (change === 'before-retry') await changeSession();
          await activate(retry);
        }
        await expect.poll(sequence).toEqual(expected);
        await expect(alert).toContainText(change ? 'tải lại trang' : 'đối chiếu');
        await expect(name(page)).toHaveValue('Táo xanh');
        await name(page).focus();
        await expect(name(page)).toBeFocused();
        // Observe past SdButton's 300 ms throttle before checking for unsolicited writes.
        // The next deliberate Save must reach the handler exactly once, even on fast runners.
        await delay(301);
        await capture(change ? 'session' : 'comparison');
        const current = direct ? { name: 'Táo', version: 1 } : { name: 'Táo đỏ', version: 2 };
        expect(await stored()).toEqual([current]);
        expect(permissionReads).toBe(0);
        expect(sequence()).toEqual(expected);
        expect(Array.from(requests.values(), r => r.scope)).toEqual(expected.map(() => 'original'));
        expect(Array.from(requests.values())[0].ifMatch).toBe('1');
        await expect(retry).toHaveCount(0);
        if (change) {
          await expect(alert).toContainText('Sao chép nội dung cần giữ rồi tải lại trang');
          await expect(accept).toHaveCount(0);
          if (!direct) await expect(submit).toBeDisabled();
          page.once('dialog', dialog => dialog.accept());
          await page.reload();
        } else {
          await expect(submit).toBeDisabled();
          await expect(page.getByText('Phiên bản mới nhất #2 · Táo đỏ')).toBeVisible();
          await activate(accept);
        }
        await expect(name(page)).toHaveValue(current.name);
        await expect(submit).toBeEnabled();
        await expect(alert).toHaveCount(0);
        await capture(change ? 'reloaded' : 'accepted');
        const recovered = change ? [...expected, 'GET 200'] : expected;
        expect(permissionReads).toBe(change ? 1 : 0);
        expect(sequence()).toEqual(recovered);
        await name(page).fill('Táo xanh');
        await activate(submit);
        await expect(page.locator('detail')).toContainText('Táo xanh');
        expect(sequence()).toEqual([...recovered, 'PUT 200', 'GET 200']);
        const later = [...requests.values()].slice(expected.length);
        expect(later.map(r => r.scope)).toEqual(later.map(() => change ? 'changed' : 'original'));
        expect(later.find(r => r.method === 'PUT')?.ifMatch).toBe(String(current.version));
        expect(await stored()).toEqual([{ name: 'Táo xanh', version: current.version + 1 }]);
        await capture('saved');
      });
    }
  });
}
