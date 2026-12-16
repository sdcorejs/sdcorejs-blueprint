import { test, expect } from '../../../../e2e/fixtures/api.fixture';
import type { Page } from '@playwright/test';

const name = (page: Page) => page.getByRole('textbox', { name: 'Tên sản phẩm' });
async function enter(page: Page, mode: string) {
  await page.goto('/alpha/product/' + mode);
  if (mode === 'create') await page.getByRole('textbox', { name: 'Mã sản phẩm' }).fill('TEST');
  await name(page).fill('Revision A');
}

for (const mode of ['create', 'one/update']) {
  for (const leave of [false, true]) {
    test(mode + ' locks fields during save, leave=' + leave, async ({ page, api }) => {
      let release!: () => void;
      const gate = new Promise<void>(resolve => { release = resolve; });
      await page.route('**/api/alpha/products**', async route => {
        if (route.request().method() !== 'GET') await gate;
        await route.fallback();
      });
      await enter(page, mode);
      const response = page.waitForResponse(r => ['POST', 'PUT'].includes(r.request().method()));
      const request = page.waitForRequest(r => ['POST', 'PUT'].includes(r.method()));
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      await request;
      try {
        await expect(name(page)).not.toBeEditable();
        await expect(page.getByRole('combobox')).toBeDisabled();
        if (leave) {
          page.once('dialog', dialog => dialog.accept());
          await page.getByRole('button', { name: 'Beta', exact: true }).click();
          await expect(page.locator('sd-table')).toContainText('BETA-one');
        }
      } finally { release(); }
      await (await response).finished();
      await expect(page.locator('body')).toContainText(leave ? 'BETA-one' : 'Revision A');
      if (leave) await expect(page).toHaveURL('/beta/product');
      else await expect(page.locator('detail')).toContainText('Revision A');
      expect([...api.records.values()].map(row => row.name)).toEqual(['Revision A']);
    });
  }
  test(mode + ' confirms success without detail rights', async ({ page, api }) => {
    api.permissions = ['MDM_PRODUCT_C_LIST', mode === 'create' ? 'MDM_PRODUCT_C_CREATE' : 'MDM_PRODUCT_C_UPDATE'];
    await enter(page, mode);
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByText('Đã lưu sản phẩm.')).toBeVisible();
    await page.getByText('Về danh sách').click();
    await expect(page).toHaveURL('/alpha/product');
    expect(api.records.size).toBe(1);
  });
}

test('an external account switch unmounts a dirty editor before reload', async ({ page, api }) => {
  await enter(page, 'one/update');
  api.permissions = [];
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.type()); await dialog.dismiss(); });
  await page.evaluate(() => {
    const channel = new BroadcastChannel('auth-change');
    channel.postMessage('switch');
    channel.close();
  });
  await expect(page).toHaveURL('/');
  expect(dialogs).toEqual([]);
  await page.getByRole('button', { name: 'Alpha', exact: true }).click();
  await expect(page).toHaveURL('/error/forbidden');
});
