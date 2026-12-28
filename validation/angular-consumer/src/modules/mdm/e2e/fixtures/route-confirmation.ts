import { writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { inPageConfirmation } from '../../../../../scripts/core-contract';
import { expect, test, type Api } from './api.fixture';

export function routeConfirmation(page: Page, api: Api) {
  const prompt = page.getByRole('dialog', { name: 'Rời đi khi chưa lưu?', exact: true });
  const native: string[] = [];
  let prompts = 0;
  page.on('dialog', dialog => {
    native.push(dialog.type());
    prompts++;
  });
  const writes = () => api.requests.filter(request => request.method !== 'GET').map(request => request.method);

  async function capture(step: string) {
    if (!inPageConfirmation) return;
    const info = test.info();
    const file = prompts + '-' + step;
    await page.screenshot({ path: info.outputPath(file + '.png'), fullPage: true, animations: 'disabled' });
    await writeFile(info.outputPath(file + '.json'), JSON.stringify({
      title: info.title, viewport: page.viewportSize(), path: new URL(page.url()).pathname,
      dom: await page.locator('body').ariaSnapshot(), writes: writes(), prompts, native,
      focus: await page.evaluate(() => ({
        tag: document.activeElement?.tagName, text: document.activeElement?.textContent?.trim().slice(0, 60),
      })),
    }, null, 2));
  }

  async function answer(choice: 'Ở lại' | 'Bỏ thay đổi') {
    if (!inPageConfirmation) {
      const dialog = await page.waitForEvent('dialog');
      expect(dialog.type()).toBe('confirm');
      await (choice === 'Ở lại' ? dialog.dismiss() : dialog.accept());
      return;
    }
    await expect(prompt).toHaveCount(1);
    prompts++;
    // Wait for Core's initial focus before tabbing. Locator.press() would refocus
    // its target and mask a late focus reset while the dialog opens.
    const stay = prompt.getByRole('button', { name: 'Ở lại', exact: true });
    await expect(stay).toBeFocused();
    if (choice === 'Bỏ thay đổi') await page.keyboard.press('Tab');
    const action = prompt.getByRole('button', { name: choice, exact: true });
    await expect(action).toBeFocused();
    await capture(choice === 'Ở lại' ? 'stay' : 'discard');
    await expect(action).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(prompt).toHaveCount(0);
  }

  return {
    capture,
    async navigate(action: () => Promise<unknown>, choice: 'Ở lại' | 'Bỏ thay đổi') {
      // Arm the native listener before navigating. During popstate the URL can change
      // while the Core dialog is still awaiting the user's decision.
      await Promise.all([answer(choice), action()]);
    },
    async verify(count: number, expectedWrites: string[] = []) {
      await expect(prompt).toHaveCount(0);
      expect(prompts).toBe(count);
      expect(native).toEqual(inPageConfirmation ? [] : Array(count).fill('confirm'));
      expect(writes()).toEqual(expectedWrites);
      await capture('end');
    },
  };
}
