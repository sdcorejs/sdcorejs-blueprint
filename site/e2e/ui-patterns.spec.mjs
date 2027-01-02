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
  await expect(page.locator('.u-matrix details')).toHaveCount(8);
  await expect(page.locator('.u-rules')).toContainText('MUST NOT chọn theo tên thiết bị');
  await expect(page.locator('.u-facts')).toHaveCount(2);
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

test('Mobile tách sắp xếp khỏi bộ lọc, bỏ lọc một chạm và giữ trang khi tiêu chí không đổi', async ({ page }) => {
  await page.goto(base);
  await act(page, 'mode:both').click();
  const desk = page.locator('.u-glass.desk'),
    mob = page.locator('.u-glass.mob');
  await act(mob, 'sorts').click();
  await act(mob, 'sortby:name-desc').click();
  await expect(act(mob, 'sorts')).toBeFocused();
  await expect(act(mob, 'sorts')).toContainText('Tên Z→A');
  await expect(act(mob, 'filters')).toHaveText('Bộ lọc');
  await expect(desk.locator('th[aria-sort=descending]')).toContainText('Tên sản phẩm');
  await act(mob, 'next').click();
  await expect(mob.locator('.u-item').first()).toBeFocused();
  await act(mob, 'filters').click();
  await act(mob, 'apply').click();
  await expect(mob.locator('.u-pager')).toContainText('2 / 3');
  await act(mob, 'filters').click();
  await mob.locator('[data-field=tempstatus]').selectOption('inactive');
  await expect(act(mob, 'apply')).toContainText('3 kết quả');
  // Đổi cách xem trước khi áp dụng: lựa chọn tạm còn nguyên.
  await act(page, 'mode:desk').click();
  await expect(desk.locator('tbody tr')).toHaveCount(5);
  await act(page, 'mode:both').click();
  await expect(mob.locator('[data-field=tempstatus]')).toHaveValue('inactive');
  await act(mob, 'apply').click();
  await expect(act(mob, 'filters')).toHaveText('Bộ lọc (1)');
  await expect(mob.locator('[data-total]')).toHaveText('3 kết quả');
  await expect(page.locator('#live')).toHaveText('3 kết quả');
  await expect(page.locator('.u-pager')).toHaveCount(0);
  await act(mob, 'unfilter').click();
  await expect(mob.locator('[data-total]')).toHaveText('14 sản phẩm');
  await act(mob, 'filters').click();
  await page.keyboard.press('Escape');
  await expect(mob.locator('.u-sheet')).toHaveCount(0);
  await expect(act(mob, 'filters')).toBeFocused();
  await mob.locator('[data-field=q]').fill('khong co');
  await expect(mob.locator('.u-empty')).toContainText('Không có sản phẩm phù hợp');
  await act(mob, 'clear').click();
  await expect(act(mob, 'sorts')).toContainText('Tên Z→A');
  await page.locator('[data-field=demo]').selectOption('empty');
  await expect(mob.locator('.u-empty')).toContainText('Chưa có sản phẩm');
  await expect(act(mob, 'clear')).toHaveCount(0);
});

test('Ô tìm chờ bộ gõ hoàn tất dấu rồi mới lọc', async ({ page }) => {
  await page.goto(base);
  await act(page, 'mode:mob').click();
  const input = page.locator('.mob [data-field=q]');
  const send = (type, value, isComposing) =>
    input.evaluate(
      (el, [type, value, isComposing]) => {
        el.value = value;
        const Kind = type === 'input' ? InputEvent : CompositionEvent;
        el.dispatchEvent(new Kind(type, { bubbles: true, isComposing }));
      },
      [type, value, isComposing],
    );
  await send('input', 'chuo', true);
  await expect(page.locator('.mob [data-total]')).toHaveText('14 sản phẩm');
  await send('compositionend', 'chuột', false);
  await expect(page.locator('.mob [data-total]')).toHaveText('3 kết quả');
});

test('Thẻ có một liên kết, thao tác nằm ngoài và focus còn chỗ về khi bản ghi rời danh sách', async ({ page }) => {
  await page.goto(base);
  await act(page, 'mode:mob').click();
  const mob = page.locator('.u-glass.mob');
  const first = mob.locator('.u-cards>li').first();
  await expect(first.getByRole('link')).toHaveCount(1);
  await expect(first.locator('a button')).toHaveCount(0);
  await mob.locator('[data-field=q]').fill('ban phim co K87');
  await act(mob, 'open:1').click();
  await act(mob, 'edit').click();
  await mob.locator('[data-field=name]').fill('Loa để bàn');
  await act(mob, 'save').click();
  await act(mob, 'back').click();
  await expect(mob.locator('[data-total]')).toHaveText('0 kết quả');
  await expect(mob.locator('[data-total]')).toBeFocused();
});

test('Thao tác dòng và chọn nhiều có đường đi trên cả hai màn, luôn qua bước xác nhận', async ({ page }) => {
  await page.goto(base);
  await act(page, 'mode:mob').click();
  const desk = page.locator('.u-glass.desk'),
    mob = page.locator('.u-glass.mob');
  await act(mob, 'more:2').click();
  await act(mob, 'toggle:2').click();
  await expect(mob.getByRole('alertdialog')).toContainText('Ngừng hoạt động Chuột không dây M2?');
  await act(mob, 'dismiss').click();
  await expect(act(mob, 'more:2')).toBeFocused();
  await act(mob, 'picking').click();
  await act(mob, 'pick:1').check();
  await act(mob, 'pick:2').check();
  await act(mob, 'next').click();
  await expect(mob.locator('.u-title')).toContainText('Đã chọn 2');
  await act(page, 'mode:desk').click();
  await expect(desk.locator('.u-bulk')).toContainText('Đã chọn 2');
  await act(desk, 'bulk').click();
  await act(desk, 'confirm').click();
  await expect(desk.locator('.u-note')).toContainText('Đã ngừng hoạt động 2 sản phẩm');
  await desk.locator('[data-field=status]').selectOption('inactive');
  await expect(desk.locator('[data-total]')).toHaveText('5 kết quả');
  await act(desk, 'pickpage').check();
  await expect(desk.locator('.u-bulk')).toContainText('Đã chọn 5');
  await desk.locator('[data-field=status]').selectOption('all');
  await expect(desk.locator('.u-bulk')).toHaveCount(0);
  await page.locator('[data-field=demo]').selectOption('read');
  await expect(page.locator('.u-stage input[type=checkbox]')).toHaveCount(0);
  await expect(page.locator('.u-acts')).toHaveCount(0);
});

test('Khung mobile không tràn ngang và vùng chạm từ 44 px ở 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['', '/try/record', '/try/summary', '/try/action', '/try/filter']) {
    await page.goto(base + path);
    await expect(page.locator('.u-glass.mob')).toBeVisible();
    const report = await page.locator('.u-glass.mob').evaluate((glass) => ({
      overflow: [glass, ...glass.querySelectorAll('.u-scroll')].some((el) => el.scrollWidth > el.clientWidth + 1),
      small: [...glass.querySelectorAll('button,a,select,label.u-item')]
        .map((el) => [el.textContent.trim() || el.ariaLabel, el.getBoundingClientRect()])
        .filter(([, box]) => box.width < 44 || box.height < 44)
        .map(([name]) => name),
    }));
    expect(report, path).toEqual({ overflow: false, small: [] });
  }
});
