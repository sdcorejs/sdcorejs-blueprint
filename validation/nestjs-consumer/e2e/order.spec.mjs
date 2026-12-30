import { test, expect } from '@playwright/test';
import { checkActionRow } from '../../primary-action.mjs';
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

// The tests share one database and some end by logging out, which revokes the session.
async function renewSessions(tenant) {
  await api.db.query('DELETE FROM app_sessions WHERE tenant=$1 AND role IS NOT NULL', [tenant]);
  await api.grant(tenant + '-author', tenant, 'writer', 'author');
  await api.grant(tenant + '-approver', tenant, 'reviewer', 'approver');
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
    await checkActionRow(page, page.getByRole('button', { name: 'Kiểm tra đơn' }),
      page.getByRole('button', { name: 'Lưu nháp' }));
    await page.keyboard.press('Enter');
    await checkActionRow(page, page.getByRole('button', { name: 'Gửi duyệt' }),
      page.getByRole('button', { name: 'Sửa đơn' }));
    await page.keyboard.press('Enter');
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
      await checkActionRow(other, other.getByRole('button', { name: 'Duyệt đơn' }),
        other.getByRole('button', { name: 'Trả lại đơn' }));
      await other.keyboard.press('Enter');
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

for (const [creator, checker, tenant] of [[next, angular, 'a'], [angular, next, 'b']]) {
  test('a price change after submission is resolved by returning the order: ' +
    (creator === next ? 'Next.js → Angular' : 'Angular → Next.js'), async ({ browser, page }) => {
    const setPrice = price => api.db.query('UPDATE mdm_products SET price=$2 WHERE tenant=$1 AND id=101', [tenant, price]);
    const [{ price }] = await api.db.query('SELECT price FROM mdm_products WHERE tenant=$1 AND id=101', [tenant]);
    const stock = () => api.db.query('SELECT id, quantity FROM inventory_stock WHERE tenant=$1 ORDER BY id', [tenant]);
    const before = await stock();
    const add = async () => {
      await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
      await page.getByRole('dialog').getByRole('button', { name: /Táo/ }).click();
    };
    const submit = async () => {
      await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
      await page.getByRole('button', { name: 'Gửi duyệt' }).click();
    };
    const context = await browser.newContext();
    try {
      await renewSessions(tenant);
      await signIn(page, creator, tenant + '-author');
      await page.goto(creator + sales);
      await page.getByLabel('Khách hàng').selectOption('1');
      await add();
      await submit();
      await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();
      const link = await page.getByText('Mở đơn đã lưu').getAttribute('href');
      const id = new URL(link, page.url()).searchParams.get('order');
      await setPrice(price + 1000);

      const other = await context.newPage();
      await signIn(other, checker, tenant + '-approver');
      await other.goto(checker + sales + '?order=' + id);
      await other.getByRole('button', { name: 'Duyệt đơn' }).click();
      await expect(other.getByText('Giá hoặc tồn kho đã đổi. Trả lại đơn để người lập sửa.')).toBeVisible();
      await other.getByRole('button', { name: 'Trả lại đơn' }).click();
      await expect(other.getByText('Đã trả đơn về nháp.')).toBeVisible();

      await page.goto(creator + sales + '?order=' + id);
      await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
      await expect(page.getByText('Giá đã đổi. Xóa dòng rồi thêm lại để lấy giá mới.')).toBeVisible();
      await page.getByRole('button', { name: 'Xóa dòng' }).click();
      await add();
      await submit();
      await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();
      const events = await api.db.query('SELECT action FROM sales_events WHERE tenant=$1 AND order_id=$2 ORDER BY version', [tenant, id]);
      expect(events.map(e => e.action)).toEqual(['submit', 'reject', 'submit']);
      expect(await stock()).toEqual(before);
    } finally {
      await setPrice(price);
      await context.close();
    }
  });
}

for (const [creator, checker, tenant] of [[next, angular, 'a'], [angular, next, 'b']]) {
  test('an order whose item fell outside the directory limit is still approved: ' +
    (creator === next ? 'Next.js → Angular' : 'Angular → Next.js'), async ({ browser, page }) => {
    const cut = 'Chỉ tìm trong 500 mặt hàng đang hiện. Danh mục có thể còn mặt hàng khác.';
    const context = await browser.newContext();
    try {
      await renewSessions(tenant);
      await api.db.query("INSERT INTO mdm_products(tenant,id,name,price,code) VALUES($1,5000,'Vải',9000,'VAI')", [tenant]);
      await api.db.query('INSERT INTO inventory_stock VALUES($1,5000,4)', [tenant]);
      await signIn(page, creator, tenant + '-author');
      await page.goto(creator + sales);
      await page.getByLabel('Khách hàng').selectOption('1');
      await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
      await expect(page.getByText(cut)).toHaveCount(0);
      await page.getByRole('dialog').getByRole('button', { name: /Vải/ }).click();
      await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
      await page.getByRole('button', { name: 'Gửi duyệt' }).click();
      await expect(page.getByText('Đã gửi duyệt.')).toBeVisible();
      const link = await page.getByText('Mở đơn đã lưu').getAttribute('href');
      const id = new URL(link, page.url()).searchParams.get('order');
      await api.db.query(`INSERT INTO mdm_products(tenant,id,name,price,code)
        SELECT $1, n, 'Hàng ' || n, 1000, 'H' || n FROM generate_series(1001,1600) n`, [tenant]);

      const other = await context.newPage();
      await signIn(other, checker, tenant + '-approver');
      await other.goto(checker + sales + '?order=' + id);
      await expect(other.getByRole('rowheader', { name: 'Vải' })).toBeVisible();
      await other.getByRole('button', { name: 'Duyệt đơn' }).click();
      await expect(other.getByText('Đã duyệt và giữ kho.')).toBeVisible();
      expect(await api.db.query('SELECT quantity FROM inventory_stock WHERE tenant=$1 AND id=5000', [tenant])).toEqual([{ quantity: 3 }]);

      await page.goto(creator + sales);
      await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
      await expect(page.getByText(cut)).toBeVisible();
      await page.getByLabel('Tìm sản phẩm').fill('Vải');
      await expect(page.getByRole('dialog').getByRole('button', { name: /Vải/ })).toHaveCount(0);
    } finally {
      await api.db.query('DELETE FROM inventory_stock WHERE tenant=$1 AND id>1000', [tenant]);
      await api.db.query('DELETE FROM mdm_products WHERE tenant=$1 AND id>1000', [tenant]);
      await context.close();
    }
  });
}
