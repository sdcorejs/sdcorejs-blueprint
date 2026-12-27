import type { Page } from '@playwright/test';
import { test, expect, product, type Api } from '../../../../e2e/fixtures/api.fixture';

const editors = [
  { mode: 'create', url: '/alpha/product/create', id: 'created', token: 'idempotency-key' },
  { mode: 'update', url: '/alpha/product/one/update', id: 'one', token: 'if-match' },
] as const;
const name = (page: Page) => page.getByRole('textbox', { name: 'Tên sản phẩm' });
const save = (page: Page) => page.getByRole('button', { name: 'Lưu', exact: true });
const writes = (api: Api) => api.requests.filter(request => request.method !== 'GET');

async function submit(page: Page, editor: (typeof editors)[number]): Promise<void> {
  await page.clock.install();
  await page.goto(editor.url);
  if (editor.mode === 'create') await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('NEW-010');
  await name(page).fill('Draft');
  await save(page).click();
}

async function expectUnconfirmed(page: Page, api: Api): Promise<void> {
  await expect(page.getByRole('alert')).toContainText('Chưa xác nhận');
  await expect(page.getByRole('alert')).not.toContainText('Không thể lưu');
  await expect(name(page)).toHaveValue('Draft');
  // Long enough for the SdButton throttle and for any automatic resend to show up.
  await page.clock.runFor(30_000);
  expect(writes(api)).toHaveLength(1);
}

function expectSameWrite(api: Api, token: string): void {
  const [first, second, ...rest] = writes(api);
  expect(rest).toEqual([]);
  expect(first.headers[token]).toBeTruthy();
  expect(second.headers[token]).toBe(first.headers[token]);
  expect(second.body).toEqual(first.body);
}

const lost: Array<{ reason: string; afterSave: NonNullable<Api['afterSave']>; wait?: number }> = [
  { reason: '504', afterSave: route => route.fulfill({ status: 504 }) },
  { reason: 'a dropped connection', afterSave: route => route.abort('connectionreset') },
  { reason: 'no response in 10 seconds', afterSave: () => new Promise<void>(() => {}), wait: 10_001 },
];

for (const editor of editors) {
  test(editor.mode + ': 503 is unconfirmed and the user can resend the same write', async ({ page, api }) => {
    api.failSave = true;
    await submit(page, editor);
    await expectUnconfirmed(page, api);
    api.failSave = false;
    await save(page).click();
    await expect(page.locator('detail')).toContainText('Draft');
    expectSameWrite(api, editor.token);
  });

  for (const { reason, afterSave, wait } of lost) {
    test(editor.mode + ': stored write answered by ' + reason + ' is unconfirmed and never applied twice', async ({ page, api }) => {
      api.afterSave = afterSave;
      await submit(page, editor);
      await expect.poll(() => api.records.size).toBe(1);
      if (wait) await page.clock.runFor(wait);
      await expectUnconfirmed(page, api);
      const stored = { ...api.records.get('alpha/' + editor.id)! };
      expect(stored.name).toBe('Draft');
      delete api.afterSave;
      await save(page).click();
      if (editor.mode === 'create') {
        await expect(page).toHaveURL('/alpha/product/created');
      } else {
        // The first write already moved the version, so the resend asks for a comparison.
        await expect(page.getByRole('alert')).toContainText('đã thay đổi');
        await expect(page.getByText('Phiên bản mới nhất #2 · Draft')).toBeVisible();
      }
      expectSameWrite(api, editor.token);
      expect([...api.records.values()]).toEqual([stored]);
    });
  }

  for (const status of [400, 403, 404, 422]) {
    test(editor.mode + ': ' + status + ' still reports a refused save', async ({ page, api }) => {
      await page.route('**/api/alpha/products**', route =>
        route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status }));
      await submit(page, editor);
      await expect(page.getByRole('alert')).toHaveText('Không thể lưu. Dữ liệu đã nhập được giữ lại.');
      await expect(name(page)).toHaveValue('Draft');
      expect(api.records.size).toBe(0);
    });
  }
}

test('create: changing the draft after a lost response keeps the first record', async ({ page, api }) => {
  api.timeoutAfterCreate = true;
  await submit(page, editors[0]);
  await expectUnconfirmed(page, api);
  await name(page).fill('Changed');
  await save(page).click();
  await expect(page.getByRole('alert')).toHaveText('Lần tạo trước đã ghi dữ liệu khác. Kiểm tra danh sách trước khi tạo mới.');
  await expect(name(page)).toHaveValue('Changed');
  expect([...api.records.values()].map(row => row.name)).toEqual(['Draft']);
});

const anyCause = 'Chưa tạo được sản phẩm. Đổi mã nếu mã đã dùng, kiểm tra danh sách nếu lần trước chưa rõ kết quả, hoặc tải lại trang nếu phiên đã đổi.';
const conflicts = [
  { reason: 'a taken code', response: { json: { code: 'CODE' } }, message: 'Mã sản phẩm đã được dùng hoặc bắt đầu bằng AUTO-. Nhập mã khác rồi bấm Lưu.' },
  { reason: 'a changed session', response: { json: { code: 'STALE_VIEW' } }, message: 'Phiên đã thay đổi nên chưa lưu. Sao chép nội dung cần giữ rồi tải lại trang.' },
  { reason: 'an unknown code', response: { json: { code: 'toString' } }, message: anyCause },
  { reason: 'no code', response: { json: { message: 'conflict' } }, message: anyCause },
  { reason: 'an HTML page', response: { contentType: 'text/html', body: '<h1>Conflict</h1>' }, message: anyCause },
  { reason: 'an empty body', response: {}, message: anyCause },
];
for (const { reason, response, message } of conflicts) {
  test('create: 409 with ' + reason + ' tells the user how to recover and keeps the draft', async ({ page, api }) => {
    await page.route('**/api/alpha/products', route =>
      route.request().method() === 'POST' ? route.fulfill({ status: 409, ...response }) : route.fallback());
    await submit(page, editors[0]);
    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(page.getByRole('textbox', { name: 'Mã sản phẩm' })).toHaveValue('NEW-010');
    await expect(name(page)).toHaveValue('Draft');
    expect(api.records.size).toBe(0);
  });
}

for (const retry of [false, true]) {
  test('update: comparison GET 409 ' + (retry ? 'on retry' : 'after 412') + ' ends reads until reload', async ({ page, api }) => {
    await page.clock.install();
    await page.goto(editors[1].url);
    await name(page).fill('Táo xanh');
    const newer = { ...product(), version: 2, name: 'Táo đỏ' };
    api.records.set('alpha/one', newer);
    const again = page.getByRole('button', { name: 'Thử tải lại phiên bản mới' });
    let temporary = retry;
    api.detail = route => route.fulfill({ status: temporary ? 503 : 409 });
    await save(page).click();
    if (retry) {
      await expect(again).toBeEnabled();
      temporary = false;
      await again.click();
    }
    await expect(page.getByRole('alert')).toContainText('Sao chép nội dung cần giữ rồi tải lại trang');
    await expect(again).toHaveCount(0);
    await expect(save(page)).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Bỏ bản nháp và dùng phiên bản mới' })).toHaveCount(0);
    await page.clock.runFor(30_000);
    await expect(name(page)).toHaveValue('Táo xanh');
    expect(api.requests.filter(r => r.url.pathname.endsWith('/one')).map(r => r.method))
      .toEqual(retry ? ['GET', 'PUT', 'GET', 'GET'] : ['GET', 'PUT', 'GET']);
    expect(writes(api)[0].headers['if-match']).toBe('"1"');
    expect(api.records.get('alpha/one')).toEqual(newer);
  });
}

test('create: a taken code can be changed and saved with the same key', async ({ page, api }) => {
  const keys: string[] = [];
  await page.route('**/api/alpha/products', async route => {
    if (route.request().method() !== 'POST') { await route.fallback(); return; }
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length === 1) await route.fulfill({ status: 409, json: { code: 'CODE' } });
    else await route.fallback();
  });
  await submit(page, editors[0]);
  await expect(page.getByRole('alert')).toContainText('Nhập mã khác');
  await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('NEW-011');
  await page.clock.runFor(301);
  await save(page).click();
  await expect(page).toHaveURL('/alpha/product/created');
  expect(keys[0]).toBeTruthy();
  expect(keys).toEqual([keys[0], keys[0]]);
  expect([...api.records.values()].map(row => row.code)).toEqual(['NEW-011']);
});

const refusedUpdates = [
  { reason: 'a changed session', response: { json: { code: 'STALE_VIEW' } } },
  { reason: 'a different product code', response: { json: { code: 'CODE' } } },
  { reason: 'an empty body', response: {} },
];
for (const { reason, response } of refusedUpdates) {
  test('update: 409 with ' + reason + ' asks for a reload, not for a newer version', async ({ page, api }) => {
    await page.route('**/api/alpha/products/one', route =>
      route.request().method() === 'PUT' ? route.fulfill({ status: 409, ...response }) : route.fallback());
    await submit(page, editors[1]);
    await expect(page.getByRole('alert')).toHaveText('Chưa lưu được vì phiên hoặc sản phẩm đã thay đổi. Sao chép nội dung cần giữ rồi tải lại trang.');
    await expect(name(page)).toHaveValue('Draft');
    await expect(page.getByRole('button', { name: 'Thử tải lại phiên bản mới' })).toHaveCount(0);
    // The record did not change, so there is no newer version to read.
    expect(api.requests.filter(r => r.method === 'GET' && r.url.pathname === '/api/alpha/products/one')).toHaveLength(1);
    expect(api.records.size).toBe(0);
  });
}
