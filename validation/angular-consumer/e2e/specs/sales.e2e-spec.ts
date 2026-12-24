import { test, expect } from '@playwright/test';

test('direct Sales entry saves lines and attachment, another session approves', async ({ browser, baseURL, page }) => {
  const session = (value: string) => [{ name: 'session', value, url: baseURL!, httpOnly: true }];
  await page.context().addCookies(session('a-author'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sales/order');
  await page.getByLabel('Khách hàng').selectOption('1');
  const open = page.getByRole('button', { name: 'Thêm sản phẩm' });
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await page.getByLabel('Tìm sản phẩm').fill('tá');
  await page.getByRole('button', { name: /Táo/ }).click();
  const qty = page.getByLabel('Số lượng Táo');
  await qty.fill('10');
  await page.getByText('Kiểm tra đơn', { exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('tồn kho');
  await qty.fill('2');
  await page.getByLabel('Giảm % Táo').fill('10');
  await page.getByLabel('Đính kèm').setInputFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('An') });
  await expect(page.getByText('note.txt')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByText('Lưu nháp', { exact: true }).click();
  await expect(page.getByText('Đã lưu bản nháp.')).toBeVisible();
  await page.getByText('Mở đơn đã lưu').click();
  await expect(page.getByText('Tổng cộng · 21600 VND')).toBeVisible();
  await page.getByText('Kiểm tra đơn', { exact: true }).click();
  await page.getByText('Sửa đơn').click();
  await expect(qty).toHaveValue('2');
  await expect(page.getByLabel('Khách hàng')).toHaveValue('1');
  await page.getByText('Kiểm tra đơn', { exact: true }).click();
  await page.getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();

  const checker = await browser.newContext();
  await checker.addCookies(session('a-approver'));
  const approval = await checker.newPage();
  await approval.goto(page.url());
  await expect(approval.getByText('note.txt')).toBeVisible();
  await approval.getByRole('button', { name: 'Duyệt đơn' }).click();
  await expect(approval.getByText('Đã duyệt và giữ kho.')).toBeVisible();
  await checker.close();
});

test('an approver returns an order and its author edits it again', async ({ browser, baseURL, page }) => {
  const session = (value: string) => [{ name: 'session', value, url: baseURL!, httpOnly: true }];
  await page.context().addCookies(session('a-author'));
  await page.goto('/sales/order');
  await page.getByLabel('Khách hàng').selectOption('1');
  await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Táo/ }).click();
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await page.getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();
  await page.getByText('Mở đơn đã lưu').click();
  await expect(page).toHaveURL(/order=/);

  const checker = await browser.newContext();
  await checker.addCookies(session('a-approver'));
  const approval = await checker.newPage();
  await approval.goto(page.url());
  await approval.getByRole('button', { name: 'Trả lại đơn' }).click();
  await expect(approval.getByText('Đã trả đơn về nháp.')).toBeVisible();
  await expect(approval.getByRole('button', { name: 'Duyệt đơn' })).toHaveCount(0);
  await checker.close();

  await page.reload();
  await page.getByLabel('Số lượng Táo').fill('2');
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await page.getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();
});
