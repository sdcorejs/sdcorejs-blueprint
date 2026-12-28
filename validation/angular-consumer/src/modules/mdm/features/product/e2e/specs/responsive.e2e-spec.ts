import { writeFile } from 'node:fs/promises';
import { test, expect } from '../../../../e2e/fixtures/api.fixture';

test('cold Product list names both page controls and restores a filtered sort with focus', async ({ page, api }, info) => {
  const rows = page.locator('sd-table').getByRole('link');
  const previous = page.getByRole('button', { name: 'Trang trước', exact: true });
  const next = page.getByRole('button', { name: 'Trang sau', exact: true });
  const search = page.getByRole('textbox', { name: 'Tìm kiếm', exact: true });
  const query = () => api.requests.filter(r => r.url.pathname === '/api/alpha/products').at(-1)?.url.searchParams;
  const capture = async (step: string) => {
    await page.screenshot({ path: info.outputPath(step + '.png'), fullPage: true });
    await writeFile(info.outputPath(step + '.json'), JSON.stringify({
      viewport: page.viewportSize(), query: query()?.toString(), dom: await page.locator('body').ariaSnapshot(),
      focus: await page.evaluate(() => ({
        tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label'),
        text: document.activeElement?.textContent?.trim().slice(0, 45),
      })),
      names: await page.getByRole('button').evaluateAll(buttons => buttons.map(button => ({
        ariaLabel: button.getAttribute('aria-label'), labelledBy: button.getAttribute('aria-labelledby'),
        title: button.getAttribute('title'),
      }))),
    }, null, 2));
  };
  await page.goto('/alpha/product');
  await expect(rows.first()).toHaveText('ALPHA-one');
  await capture('cold');
  await expect(previous).toBeVisible();
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await next.focus();
  await expect(next).toBeFocused();
  await capture('next-focus');
  await next.press('Enter');
  await expect(rows.first()).toHaveText('ALPHA-21');
  expect(query()?.get('pageNumber')).toBe('1');
  await previous.focus();
  await expect(previous).toBeFocused();
  await capture('previous-focus');
  await previous.press('Enter');
  await expect(rows.first()).toHaveText('ALPHA-one');
  expect(query()?.get('pageNumber')).toBe('0');
  // Each value matches a single field. A numeric term alone would match both.
  for (const [step, term] of [['code', 'ALPHA-29'], ['name', 'product 29'], ['filtered', '29']]) {
    await search.fill(term);
    await search.press('Enter');
    await expect.poll(() => JSON.parse(query()?.get('filters') ?? '[]')).toEqual([{
      operator: 'OR', data: ['code', 'name'].map(field => ({ field, operator: 'CONTAIN', data: term })),
    }]);
    await expect(rows).toHaveText(['ALPHA-29']);
    await capture(step);
  }
  await page.getByRole('button', { name: 'Mã sản phẩm', exact: true }).press('Enter');
  await expect.poll(() => query()?.get('orders')).toContain('ASC');
  await expect(rows).toHaveText(['ALPHA-29']);
  await capture('sorted');
  await rows.first().press('Enter');
  await expect(page.locator('detail')).toBeVisible();
  await capture('detail');
  await page.goBack();
  await expect(rows).toHaveText(['ALPHA-29']);
  await expect(rows.first()).toBeFocused();
  await expect(search).toHaveValue('29');
  expect(query()?.get('orders')).toContain('ASC');
  await capture('back');
  // Core hides the paginator for a single match. Restore the complete list first.
  await search.fill('');
  await search.press('Enter');
  await expect(rows).toHaveCount(20);
  await expect(previous).toHaveAccessibleName('Trang trước');
  await expect(next).toHaveAccessibleName('Trang sau');
  await capture('restored');
});

test('Core list owns scroll and keeps pagination inside the viewport', async ({ page, api }) => {
  await page.goto('/alpha/product');
  await expect(page.locator('sd-table')).toContainText('ALPHA-one');
  await expect(page.locator('mat-paginator')).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1);
  expect(overflow).toBe(false);
  const query = api.requests.find(request => request.url.pathname === '/api/alpha/products')?.url.searchParams;
  expect(query?.get('pageNumber')).toBe('0');
  await page.screenshot({ path: test.info().outputPath('list.png'), fullPage: true });
  await page.getByRole('link', { name: 'ALPHA-one', exact: true }).click();
  await expect(page.locator('detail')).toContainText('Chi tiết sản phẩm #ALPHA-one');
});

test('Core form fits narrow screens and keeps required controls visible', async ({ page, api }) => {
  await page.goto('/alpha/product/create');
  await expect(page.getByRole('textbox', { name: 'Tên sản phẩm' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeInViewport();
  await page.screenshot({ path: test.info().outputPath('form.png'), fullPage: true });
});
