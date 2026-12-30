// Shared by the independently installed Playwright consumers.
import assert from 'node:assert/strict';

export async function checkActionRow(page, primary, secondary) {
  const viewport = page.viewportSize();
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await primary.scrollIntoViewIfNeeded();
    const last = await primary.evaluate(el => {
      const { right, left, top } = el.getBoundingClientRect();
      const row = el.parentElement.getBoundingClientRect();
      return { right, left, top, end: row.right, label: el.textContent.trim(),
        overflow: document.documentElement.scrollWidth > innerWidth };
    });
    const context = last.label + ' at ' + width + 'px';
    assert.ok(!last.overflow && last.left >= 0 && last.right <= width, context + ' overflows');
    assert.ok(Math.abs(last.end - last.right) < 1, context + ' is not at the right edge');
    if (secondary) {
      const first = await secondary.boundingBox();
      assert.ok(first && (first.x + first.width <= last.left || first.y + first.height <= last.top),
        context + ' must follow the secondary action without overlap');
    }
  }
  await page.setViewportSize(viewport);
  if (secondary) {
    await secondary.focus();
    await page.keyboard.press('Tab');
    assert.ok(await primary.evaluate(el => el === document.activeElement), 'Tab should reach the primary action');
  }
}

export async function checkProductActions(page, expect, { favorite }) {
  const button = name => page.getByRole('button', { name, exact: true });
  const link = name => page.getByRole('link', { name, exact: true });
  const list = '/mdm/product';
  await page.goto(list);
  const create = link('Tạo sản phẩm');
  await checkActionRow(page, create);
  await create.press('Enter');
  await expect(page).toHaveURL(list + '/create');

  const name = page.getByLabel('Tên sản phẩm');
  const discard = button('Bỏ bản nháp');
  for (const step of ['create', 'update']) {
    if (step === 'update') {
      await page.goto(list + '/1');
      const edit = link('Cập nhật');
      await checkActionRow(page, edit, favorite ? button('Yêu thích') : null);
      await edit.press('Enter');
      await expect(page).toHaveURL(list + '/1/update');
    }
    await expect(name).toBeVisible();
    const initial = await name.inputValue();
    await expect(discard).toHaveCount(0);
    await checkActionRow(page, button('Lưu'));
    await name.fill('Cam mới');
    await expect(discard).toBeVisible();
    await checkActionRow(page, button('Lưu'), discard);
    await discard.press('Enter');
    await expect(name).toHaveValue(initial);
    await expect(discard).toHaveCount(0);
  }
}
