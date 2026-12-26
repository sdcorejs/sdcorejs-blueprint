import { test, expect } from '@playwright/test';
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
