import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const base = '#/ui-patterns/product-list';
const act = (scope, action) => scope.locator(`[data-do="${action}"]`);
const part = (page, name) => page.locator(`[data-part="${name}"]`);

test('Từ tab UI Patterns tới quy tắc, mẫu thử và đúng nguồn Markdown', async ({ page }, info) => {
  await page.goto('#/');
  await expect(page.locator('.stack-tab')).toHaveText(['UI Patterns', 'Angular', 'NestJS', 'Next.js']);
  await page.locator('[data-stack=ui-patterns]').click();
  await expect(page.locator('[data-stack=ui-patterns]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#page-title')).toHaveText('Danh sách sản phẩm');
  await act(page, 'source').click();
  const dialog = page.getByRole('dialog');
  const path = 'ui-patterns/patterns/product-list.md';
  await expect(dialog.locator('select')).toHaveValue(path);
  expect(await dialog.locator('pre').textContent()).toEqual(
    readFileSync(new URL('../../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
  );
  if (info.project.name === 'mobile') {
    await dialog.getByRole('combobox').selectOption('ui-patterns/frameworks/nextjs.md');
  } else {
    await expect(dialog.locator('[aria-current=page]')).toHaveAttribute('data-source', path);
    await dialog.getByRole('button', { name: 'nextjs.md' }).click();
  }
  await expect(dialog.locator('pre')).toContainText('next/link');
  await page.keyboard.press('Escape');
  await part(page, 'rules').click();
  await expect(page.locator('.u-matrix details')).toHaveCount(6);
  const filter = page.locator('[data-rule=filter]');
  await filter.locator('summary').click();
  await filter.getByRole('link').click();
  await expect(page.locator('.u-trial')).toContainText('Tìm và lọc');
  await expect(page.locator('.u-sheet')).toBeVisible();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  if (info.project.name === 'mobile') await page.locator('.search-toggle').click();
  await page.locator('#page-search').fill('Next.js shadcn mobile');
  await page.locator('.search-results a').first().click();
  await expect(page).toHaveURL(/implementation\/nextjs\/shadcn-ui\/mobile$/u);
  await expect(page.locator('.v-editor')).toContainText('ProductCards');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Lọc tạm trên mobile, quay về đúng sản phẩm và giữ quyền khi đổi cách hiển thị', async ({ page }) => {
  await page.goto(base);
  await act(page, 'mode:both').click();
  const desk = page.locator('.u-glass.desk'),
    mob = page.locator('.u-glass.mob');
  await desk.locator('[data-field=q]').fill('chuột');
  await expect(mob.locator('.u-item')).toHaveCount(3);
  await act(mob, 'filters').click();
  await mob.locator('[data-field=tempstatus]').selectOption('inactive');
  await mob.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(desk.locator('tbody tr')).toHaveCount(3);
  await act(mob, 'filters').click();
  await mob.locator('[data-field=tempstatus]').selectOption('inactive');
  await act(mob, 'apply').click();
  await expect(desk.locator('tbody tr')).toHaveCount(1);
  await act(desk, 'open:7').click();
  await expect(mob.locator('.u-detail')).toContainText('SP-007');
  await act(mob, 'back').click();
  await expect(act(mob, 'open:7')).toBeFocused();
  await page.locator('[data-field=demo]').selectOption('read');
  await expect(act(page, 'create')).toHaveCount(0);
});

test('Hai host React dùng chung ví dụ nhưng chọn đúng liên kết và giữ bản nháp', async ({ page }) => {
  await page.goto(base + '/implementation/react/shadcn-ui/mobile');
  const lines = page.locator('.v-line>span');
  await expect(page.locator('.v-table')).toContainText('a[href]');
  const shared = await lines.allTextContents();
  await act(page, 'create').click();
  await page.locator('[data-field=name]').fill('Chuột M8');
  await act(page, 'framework:nextjs').click();
  expect(await lines.allTextContents()).toEqual(shared);
  await expect(page.locator('.v-table')).toContainText('next/link');
  await act(page, 'file:link').click();
  await expect(page.locator('.v-editor pre')).toContainText('next/link');
  await act(page, 'framework:angular').click();
  await expect(page.locator('.v-missing')).toContainText('Chưa có mẫu');
  await expect(page.locator('.v-editor')).toHaveCount(0);
  await act(page.locator('.v-choices'), 'system:ant-design').click();
  await act(page, 'device:desktop').click();
  await expect(page.locator('[data-field=name]')).toHaveValue('Chuột M8');
  await expect(page.locator('.v-editor pre')).toContainText('nz-table');
  await part(page, 'rules').click();
  const trial = page.locator('[data-rule=page]');
  await trial.locator('summary').click();
  await trial.getByRole('link').click();
  await expect(page.locator('.u-pager').first()).toContainText('2 / 3');
  await part(page, 'implementation').click();
  await expect(page.locator('[data-field=name]')).toHaveValue('Chuột M8');
  await page.reload();
  await expect(page.locator('.v-kit')).toContainText('NG-ZORRO');
  await expect(page.locator('.v-table')).toContainText('RouterLink');
  await expect(page.locator('.u-table')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
