import { test, expect } from '@playwright/test';

const api = 'http://127.0.0.1:4322';
test.beforeEach(async ({ request }) => {
  await request.post(api + '/reset');
  await request.post(api + '/sales-seed');
});

test('order survives reload, is submitted, and reserved once by another user', async ({ browser, page, baseURL, request }) => {
  const session = value => [{ name: 'session', value, httpOnly: true, url: baseURL }];
  await page.context().addCookies(session('a-author'));
  await page.setViewportSize({ width: 390, height: 844 });
  const html = await page.goto('/sales/order');
  expect(await html.text()).not.toContain('a-author');
  await page.getByLabel('Khách hàng').selectOption('1');
  const warning = page.waitForEvent('dialog').then(async dialog => {
    expect(dialog.type()).toBe('confirm');
    await dialog.dismiss();
  });
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).click();
  await warning;
  await expect(page.getByLabel('Khách hàng')).toHaveValue('1');
  await page.getByText('Thêm sản phẩm').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const name of ['Táo', 'Bưởi']) {
    await page.getByText('Thêm sản phẩm').click();
    await page.getByLabel('Tìm sản phẩm').fill(name);
    await page.getByRole('button', { name: new RegExp(name) }).click();
  }
  await page.getByLabel('Số lượng Táo').fill('2');
  await page.getByLabel('Giảm % Táo').fill('10');
  await page.getByLabel('Đính kèm').setInputFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('Giao sáng') });
  await expect(page.getByText('note.txt')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const save = page.waitForResponse(r => r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  expect((await save).headers()['x-request-id']).toMatch(/^[a-f0-9-]{36}$/);
  await expect(page.getByText('Đã lưu bản nháp.')).toBeVisible();
  await page.getByText('Mở đơn đã lưu').click();
  await expect(page).toHaveURL(/order\?order=/);
  await expect(page.getByText('Tổng cộng · 41600 VND')).toBeVisible();
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await page.getByText('Sửa đơn').click();
  await expect(page.getByLabel('Giảm % Táo')).toHaveValue('10');
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await page.getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();

  const other = await browser.newContext();
  await other.addCookies(session('a-approver'));
  const approver = await other.newPage();
  await approver.goto(page.url());
  await expect(approver.getByRole('list', { name: 'Lịch sử' })).toContainText('v2 · Gửi duyệt');
  await approver.getByText('note.txt').click();
  await expect(approver.getByText('Giao sáng')).toBeVisible();
  await approver.getByRole('button', { name: 'Duyệt đơn' }).click();
  await expect(approver.getByText('Đã duyệt và giữ kho.')).toBeVisible();
  await approver.reload();
  await expect(approver.getByRole('list', { name: 'Lịch sử' })).toContainText('v3 · Duyệt đơn');
  await expect(approver.getByRole('button', { name: 'Duyệt đơn' })).toHaveCount(0);
  const result = await request.get(api + '/sales/directory', { headers: { Authorization: 'Bearer a-author' } });
  expect((await result.json()).stock).toEqual({ 101: 7, 102: 5 });
  await request.post(api + '/history-fail');
  await approver.reload();
  await expect(approver.getByText('Chưa tải được lịch sử.')).toBeVisible();
  await expect(approver.getByText('Tổng cộng · 41600 VND')).toBeVisible();
  await other.close();
});
