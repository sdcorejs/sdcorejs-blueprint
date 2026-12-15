import { expect, test } from '@playwright/test';
import fs from 'node:fs';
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
  await expect(page.locator('li a')).toHaveText(['Ổi', 'Dâu']);
  await page.goBack();
  await expect(page.locator('li a')).toHaveText(['Ổi']);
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
  await field.fill('Fail');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('Chưa xác nhận');
  await expect(field).toHaveValue('Fail');
  await field.fill('Bơ');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(heading(page)).toHaveText('Bơ');
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).click();
  await expect(page.locator('li a')).toContainText(['Bơ']);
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
