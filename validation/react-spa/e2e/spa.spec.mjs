import { test, expect } from '@playwright/test';
import { checkProductActions } from '../../primary-action.mjs';
import fs from 'node:fs';

const list = '/mdm/product';
const signIn = (context, url, value) => context.addCookies([{ name: 'session', value, url, httpOnly: true }]);

test.beforeEach(async ({ context, baseURL }) => signIn(context, baseURL, 'spa-editor'));

test('Product keeps the primary action last on desktop and mobile', async ({ page }) => {
  await checkProductActions(page, expect, { favorite: false });
});

test('built client bundle, direct links, stock and read permission', async ({ page, context, baseURL, request }) => {
  expect(fs.existsSync('node_modules/next')).toBe(false);
  expect(fs.existsSync('generated/src/app')).toBe(false);
  for (const asset of fs.readdirSync('dist/assets')) {
    expect(fs.readFileSync('dist/assets/' + asset, 'utf8')).not.toMatch(/spa-editor|spa-reader|PRODUCT_API_ORIGIN/);
  }
  expect((await request.get('/assets/missing.js')).status()).toBe(404);
  await context.clearCookies();
  await page.goto(list + '/1');
  await expect(page.locator('h1')).toHaveText('Vui lòng đăng nhập');
  await signIn(context, baseURL, 'spa-reader');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Cam');
  await expect(page.getByText('Cập nhật')).toHaveCount(0);
  await page.getByText('Kiểm tra tồn kho').click();
  await expect(page.getByRole('status')).toHaveText('Còn 0 sản phẩm');
  await page.goto(list + '/1/update');
  await expect(page.locator('h1')).toHaveText('Bạn không có quyền');
  await page.goto(list + '/777');
  await expect(page.locator('h1')).toHaveText('Không tìm thấy sản phẩm');
});

test('filters, history and pagination use React Router', async ({ page }) => {
  await page.goto(list);
  await page.getByText('Trang sau').click();
  await expect(page.locator('li a')).toHaveText(['Ổi']);
  await page.goBack();
  await expect(page.locator('li a')).toHaveText(['Cam', 'Dâu']);
  await page.getByRole('searchbox').fill('Dâu');
  await page.getByText('Lọc').click();
  await expect(page.locator('li a')).toHaveText(['Dâu']);
  await page.reload();
  await expect(page.getByRole('searchbox')).toHaveValue('Dâu');
  await page.getByText('Dâu', { exact: true }).click();
  await expect(page.locator('h1')).toHaveText('Dâu');
});

test('superseded loader cannot overwrite the later product', async ({ page }) => {
  await page.goto(list);
  const gate = Promise.withResolvers();
  await page.route('**/api/products/1', async route => { await gate.promise; await route.continue(); });
  const pending = page.waitForRequest('**/api/products/1');
  await page.getByText('Cam').click();
  await pending;
  const cancelled = page.waitForEvent('requestfailed', r => r.url().endsWith('/api/products/1'));
  await page.getByText('Dâu').click();
  await cancelled;
  gate.resolve();
  await expect(page.locator('h1')).toHaveText('Dâu');
});

test('create, restore local draft, update and refresh against SQLite', async ({ page }) => {
  await page.goto(list + '/create');
  const name = page.getByLabel('Tên sản phẩm');
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await name.fill('Mận');
  await page.getByRole('link', { name: 'Sản phẩm' }).click();
  await page.getByText('Tạo sản phẩm').click();
  await expect(name).toHaveValue('Mận');
  await save.click();
  await expect(page.locator('h1')).toHaveText('Mận');
  await page.getByText('Cập nhật').click();
  await name.fill('Mơ');
  await save.click();
  await expect(page.locator('h1')).toHaveText('Mơ');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Mơ');
});

test('an old tab cannot save into a different session', async ({ page, context, baseURL }) => {
  await page.goto(list + '/1/update');
  const name = page.getByLabel('Tên sản phẩm');
  await name.fill('Draft');
  await signIn(context, baseURL, 'spa-reader');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText('phiên hiện tại');
  await expect(name).toHaveValue('Draft');
});

test('failed conflict comparison retains the draft and prevents another PUT', async ({ page }) => {
  await page.goto(list + '/1/update');
  const name = page.getByLabel('Tên sản phẩm');
  await name.fill('Draft');
  const calls = [];
  await page.route('**/api/products/1', async route => {
    const method = route.request().method();
    calls.push(method);
    await route.fulfill({ status: method === 'PUT' ? 412 : 503 });
  });
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.click();
  await expect(page.getByRole('link', { name: 'Đối chiếu ở tab mới' })).toHaveAttribute('href', list + '/1');
  await expect(save).toBeDisabled();
  await expect(name).toHaveValue('Draft');
  expect(calls).toEqual(['PUT', 'GET']);
});
