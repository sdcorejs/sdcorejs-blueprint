import { test, expect, product } from '../../../../e2e/fixtures/api.fixture';

test('create validates, preserves draft on failed save, then saves only SaveReq fields', async ({ page, api }) => {
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.type()); await dialog.accept(); });
  await page.clock.install();
  await page.goto('/alpha/product/create');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('bắt buộc');
  expect(api.requests.filter(request => request.method === 'POST')).toHaveLength(0);
  await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('NEW-001');
  await page.getByRole('textbox', { name: 'Tên sản phẩm' }).fill('New product');
  api.failSave = true;
  // SdButton 22.3.1 intentionally throttles repeated clicks for 300 ms.
  await page.clock.runFor(301);
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Không thể lưu');
  await expect(page.getByRole('textbox', { name: 'Tên sản phẩm' })).toHaveValue('New product');
  api.failSave = false;
  await page.clock.runFor(301);
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/alpha\/product\/created$/);
  await expect(page.locator('detail')).toContainText('New product');
  expect(api.requests.filter(request => request.method === 'POST').at(-1)?.body).toEqual({ code: 'NEW-001', name: 'New product', status: 'active' });
  const closed = page.waitForEvent('close');
  await page.close({ runBeforeUnload: true });
  await closed;
  expect(dialogs).toEqual([]);
});

test('update receives preload, locks business identifier and saves edited data', async ({ page, api }) => {
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.type()); await dialog.accept(); });
  await page.goto('/alpha/product/one/update');
  await expect(page.getByRole('textbox', { name: 'Mã sản phẩm' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Tên sản phẩm' })).toHaveValue('alpha product one');
  expect(api.requests.filter(request => request.url.pathname.endsWith('/products/one'))).toHaveLength(1);
  await page.getByRole('textbox', { name: 'Tên sản phẩm' }).fill('Updated product');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/one$/);
  await expect(page.locator('detail')).toContainText('Updated product');
  await page.getByRole('button', { name: 'Quay lại' }).click();
  await expect(page.locator('sd-table')).toContainText('Updated product');
  expect(api.requests.find(request => request.method === 'PUT')?.body).toEqual({ code: 'ALPHA-one', name: 'Updated product', status: 'active' });
  const closed = page.waitForEvent('close');
  await page.close({ runBeforeUnload: true });
  await closed;
  expect(dialogs).toEqual([]);
});

test('status wrapper opens by keyboard and changes the submitted enum', async ({ page, api }) => {
  await page.goto('/alpha/product/one/update');
  const select = page.getByRole('combobox', { name: 'Trạng thái' });
  await select.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('option', { name: 'Ngừng hoạt động' }).click();
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/one$/);
  expect(api.requests.find(request => request.method === 'PUT')?.body).toMatchObject({ status: 'inactive' });
});

test('reverting an edit to the loaded value does not prompt for an unchanged draft', async ({ page, api }) => {
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  await page.goto('/alpha/product/one/update');
  const name = page.getByRole('textbox', { name: 'Tên sản phẩm' });
  await name.fill('temporary change');
  await name.fill('alpha product one');
  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  await expect(page).toHaveURL(/\/one$/);
  expect(dialogs).toEqual([]);
});

test('one create intent survives an ambiguous response', async ({ page, api }) => {
  await page.clock.install();
  api.timeoutAfterCreate = true;
  await page.goto('/alpha/product/create');
  await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('NEW-002');
  await page.getByRole('textbox', { name: 'Tên sản phẩm' }).fill('Retry');
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('Không thể lưu');
  await page.clock.runFor(301);
  await save.click();
  await expect(page).toHaveURL(/created$/);
  expect(api.records.size).toBe(1);
  expect(api.requests.filter(r => r.method === 'POST')).toHaveLength(2);
});

test('stale edit preserves draft and newer server data', async ({ page, api }) => {
  await page.clock.install();
  await page.goto('/alpha/product/one/update');
  const name = page.getByRole('textbox', { name: 'Tên sản phẩm' });
  await name.fill('Draft');
  api.records.set('alpha/one', { ...product(), version: 2, name: 'Newer' });
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('đã thay đổi');
  await expect(name).toHaveValue('Draft');
  expect(api.records.get('alpha/one')?.name).toBe('Newer');
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await expect(save).toBeDisabled();
  await expect(page.getByText('Phiên bản mới nhất #2 · Newer')).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ bản nháp và dùng phiên bản mới' }).click();
  await expect(name).toHaveValue('Newer');
  await expect(save).toBeEnabled();
  await name.fill('Merged');
  await page.clock.runFor(301);
  await save.click();
  await expect(page).toHaveURL(/\/one$/);
  expect(api.records.get('alpha/one')).toMatchObject({ version: 3, name: 'Merged' });
});

test('comparison can retry a failed read without resending the stale write', async ({ page, api }) => {
  await page.goto('/alpha/product/one/update');
  const name = page.getByRole('textbox', { name: 'Tên sản phẩm' });
  await name.fill('Keep me');
  api.records.set('alpha/one', { ...product(), version: 2, name: 'Current' });
  api.detail = async route => { await route.fulfill({ status: 503 }); };
  const save = page.getByRole('button', { name: 'Lưu', exact: true });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('Chưa tải được phiên bản mới');
  await expect(save).toBeDisabled();
  delete api.detail;
  await page.getByRole('button', { name: 'Thử tải lại phiên bản mới' }).click();
  await expect(page.getByText('Phiên bản mới nhất #2 · Current')).toBeVisible();
  await expect(name).toHaveValue('Keep me');
  expect(api.requests.filter(r => r.method === 'PUT')).toHaveLength(1);
});
