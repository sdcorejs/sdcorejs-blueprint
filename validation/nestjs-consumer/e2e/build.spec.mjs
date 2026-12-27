import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../../angular-consumer/', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('Angular gateway serves this checkout’s production bundle and locked framework', async ({ page }) => {
  const lock = read('package-lock.json');
  const { packages } = JSON.parse(lock);
  const version = name => packages['node_modules/' + name].version;
  const index = read('dist/consumer/browser/index.html');
  const main = index.toString().match(/src="(main-[\w-]+\.js)"/)?.[1];
  expect(main).toBeTruthy();
  const response = page.waitForResponse('http://127.0.0.1:4317/' + main);
  const home = await page.goto('http://127.0.0.1:4317/');
  expect(hash(await home.body())).toBe(hash(index));
  const digest = hash(read('dist/consumer/browser/' + main));
  expect(hash(await (await response).body())).toBe(digest);
  await expect(page.locator('[ng-version]')).toHaveAttribute('ng-version', version('@angular/core'));
  console.log('Angular served', version('@angular/core'), 'Core', version('@sdcorejs/angular'),
    'main', main, 'SHA256', digest, 'lock SHA256', hash(lock));
});
