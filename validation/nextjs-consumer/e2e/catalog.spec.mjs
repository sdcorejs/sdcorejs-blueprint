import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const api = 'http://127.0.0.1:4322';
const path = '/vi/catalog/cam';
const webhook = '/api/catalog/revalidate';
const data = { locale: 'vi', slug: 'cam' };
const headers = { authorization: 'Bearer local-publish-only' };

test('localized SSG is in the build and contains canonical links without JS', async ({ browser, baseURL }) => {
  const { routes } = JSON.parse(fs.readFileSync('generated/.next/prerender-manifest.json', 'utf8'));
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  for (const locale of ['vi', 'en']) {
    const url = '/' + locale + '/catalog';
    expect(routes[url]).toBeTruthy();
    await page.goto(url);
    await expect(page.locator('h1')).toHaveText(locale === 'vi' ? 'Danh mục trái cây' : 'Fruit catalog');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', baseURL + url);
    await expect(page.locator('link[hreflang]')).toHaveCount(2);
  }
  await ctx.close();
});

test('ISR shares public data only and refreshes just the published locale on a valid webhook', async ({ request, page, baseURL }) => {
  await request.post(api + '/reset');
  const publish = (locale = 'vi') => request.post(webhook, { data: { ...data, locale }, headers });
  expect((await publish()).status()).toBe(204);
  expect((await publish('en')).status()).toBe(204);
  await page.context().addCookies([{ name: 'session', value: 'editor', url: baseURL }]);
  await page.goto(path);
  await expect(page).toHaveTitle('Cam');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', baseURL + path);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', 'Trái cây theo mùa');
  await page.goto('/en/catalog/cam');
  await expect(page).toHaveTitle('Orange');
  const reads = async () => (await (await request.get(api + '/public-stats')).json()).publicReads;
  const initial = await reads();
  expect(initial).toBe(2);
  await request.post(api + '/publish');
  expect((await request.post(webhook, { data })).status()).toBe(401);
  expect((await publish('xx')).status()).toBe(400);
  const cached = await request.get(path);
  expect(await cached.text()).toContain('<h1>Cam</h1>');
  expect(await reads()).toBe(initial);
  expect((await publish()).status()).toBe(204);
  await page.goto(path);
  await expect(page).toHaveTitle('Cam sành');
  await expect(page.locator('h1')).toHaveText('Cam sành');
  expect(await (await request.get('/en/catalog/cam')).text()).toContain('Orange');
  expect(await reads()).toBe(initial + 1);
});

test('CMS rename and withdrawal refresh index, sitemap and both slug paths', async ({ request }) => {
  await request.post(api + '/reset');
  const update = () => request.post(webhook, { headers, data: { ...data, slug: 'cam-sanh', previousSlug: 'cam' } });
  const get = async url => (await request.get(url)).text();
  await request.post(api + '/rename');
  expect((await update()).status()).toBe(204);
  expect(await get('/vi/catalog')).toContain('href="/vi/catalog/cam-sanh"');
  expect(await get('/sitemap.xml')).toContain('/vi/catalog/cam-sanh</loc>');
  const old = await request.get(path, { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toContain('/vi/catalog/cam-sanh');
  expect(await get(path + '-sanh')).toContain('<h1>Cam</h1>');
  await request.post(api + '/withdraw');
  expect((await update()).status()).toBe(204);
  expect(await get('/vi/catalog')).not.toContain('/vi/catalog/cam-sanh');
  const sitemap = await get('/sitemap.xml');
  expect(sitemap).not.toContain('/vi/catalog/cam-sanh');
  expect(sitemap).toContain('/en/catalog/cam</loc>');
  expect((await request.get(path + '-sanh')).status()).toBe(404);
  await request.post(api + '/reset');
  await update();
});
