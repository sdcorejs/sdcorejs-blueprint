import { test, expect } from '@playwright/test';
import { start } from '../test/fixture.mjs';

const next = 'http://127.0.0.1:4321';
const angular = 'http://127.0.0.1:4317';
const sales = '/sales/order';
let api;
test.beforeAll(async () => { api = await start(4330); });
test.afterAll(async () => { await api?.shutdown(); });

async function signIn(page, host, token) {
  await page.context().addCookies([{ name: 'session', value: token, httpOnly: true, url: host, sameSite: 'Lax' }]);
}

for (const [creator, checker, tenant] of [[next, angular, 'a'], [angular, next, 'b']]) {
  test((creator === next ? 'Next.js → Angular' : 'Angular → Next.js') + ' → NestJS → PostgreSQL', async ({ browser, page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, creator, tenant + '-author');
    const initial = await page.goto(creator + sales);
    if (creator === next) {
      const html = await initial.text();
      expect(html).toContain('Lập đơn hàng');
      expect(html).not.toContain(tenant + '-author');
    }
    await page.getByLabel('Khách hàng').selectOption('1');
    for (const fruit of ['Táo', 'Bưởi']) {
      await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
      await page.getByLabel('Tìm sản phẩm').fill(fruit);
      await page.getByRole('button', { name: new RegExp(fruit) }).click();
    }
    await page.getByLabel('Số lượng Táo').fill('2');
    await page.getByLabel('Giảm % Táo').fill('10');
    await page.getByLabel('Đính kèm').setInputFiles({
      name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('Giao sáng'),
    });
    await expect(page.getByText('note.txt')).toBeVisible();
    await page.getByRole('button', { name: 'Lưu nháp' }).click();
    await expect(page.getByText('Đã lưu bản nháp.')).toBeVisible();
    await page.getByText('Mở đơn đã lưu').click();
    await expect(page).toHaveURL(/order\?order=[0-9a-f-]{36}$/);
    const id = new URL(page.url()).searchParams.get('order');
    await expect(page.getByText('Tổng cộng · 41600 VND')).toBeVisible();
    // The cookie is host-scoped, so the same author can open a stale draft on the other app.
    const stale = await page.context().newPage();
    await stale.goto(checker + sales + '?order=' + id);
    await expect(stale.getByLabel('Số lượng Táo')).toHaveValue('2');
    await stale.getByLabel('Số lượng Táo').fill('3');
    await expect(stale.getByText('Tổng cộng · 52400 VND')).toBeVisible();
    await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
    await page.getByRole('button', { name: 'Gửi duyệt' }).click();
    await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();

    const conflict = stale.waitForResponse(r => r.request().method() === 'PUT' && r.url().endsWith('/' + id));
    await stale.getByRole('button', { name: 'Lưu nháp' }).click();
    expect((await conflict).status()).toBe(412);
    await expect(stale.getByText('Đơn đã thay đổi. Sao chép nội dung trước khi mở lại.')).toBeVisible();
    await expect(stale.getByLabel('Số lượng Táo')).toHaveValue('3');
    await stale.close();

    const context = await browser.newContext();
    try {
      const other = await context.newPage();
      await signIn(other, checker, tenant + '-approver');
      await other.goto(checker + sales + '?order=' + id);
      await expect(other.getByText('Tổng cộng · 41600 VND')).toBeVisible();
      await other.getByText('note.txt').click();
      await expect(other.getByText('Giao sáng')).toBeVisible();
      const response = other.waitForResponse(r => r.request().method() === 'PUT' && r.url().endsWith('/' + id));
      await other.getByRole('button', { name: 'Duyệt đơn' }).click();
      await expect(other.getByText('Đã duyệt và giữ kho.')).toBeVisible();
      const trace = (await response).headers()['x-request-id'];
      expect(trace).toMatch(/^[\da-f-]{36}$/);
      await Promise.all([other.reload(), page.reload()]);
      await expect(other.getByText('Tổng cộng · 41600 VND')).toBeVisible();
      await expect(other.getByRole('button', { name: 'Duyệt đơn' })).toHaveCount(0);
      await expect(page.getByText('Tổng cộng · 41600 VND')).toBeVisible();
      const nextPage = checker === next ? other : page;
      await expect(nextPage.getByRole('list', { name: 'Lịch sử' })).toContainText('v3 · Duyệt đơn');
      const events = await api.db.query('SELECT action,request_id FROM sales_events WHERE tenant=$1 AND order_id=$2 ORDER BY version', [tenant, id]);
      expect(events.map(e => e.action)).toEqual(['save', 'submit', 'approve']);
      expect(events[2].request_id).toBe(trace);
      expect(api.logs.some(e => e.requestId === trace && e.status === 200)).toBe(true);
      const stock = await api.db.query('SELECT quantity FROM inventory_stock WHERE tenant=$1 ORDER BY id', [tenant]);
      expect(stock).toEqual([{ quantity: 7 }, { quantity: 5 }]);
      await nextPage.getByRole('button', { name: 'Đăng xuất' }).click();
      await expect(nextPage).toHaveURL(next + '/access');
      const token = tenant + (checker === next ? '-approver' : '-author');
      expect((await api.call(token, '/sales/' + id)).status).toBe(401);
    } finally { await context.close(); }
  });
}
