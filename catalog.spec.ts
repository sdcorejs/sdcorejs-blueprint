import { writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { test, expect } from '../src/modules/mdm/e2e/fixtures/api.fixture';

test('late catalog uses real JS and translated names without focus loss', async ({ page, api, browser }, info) => {
  const host = process.env.CANDIDATE_HOST;
  expect(['default','initializer']).toContain(host);
  const stats = JSON.parse(await readFile('dist/consumer/browser-stats.json', 'utf8'));
  const files = Object.keys(stats.outputs).filter(k => stats.outputs[k].entryPoint?.endsWith('sdcorejs-angular-i18n-locales-vi.mjs'));
  expect(files).toHaveLength(1);
  const vi = files[0];
  const main = Object.keys(stats.outputs).find(f => /^main-.*\.js$/.test(f))!;
  const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex');
  const receivedMain = page.waitForResponse('**/' + main);
  const receivedVI = page.waitForResponse('**/' + vi);
  const { promise: held, resolve: release } = Promise.withResolvers<void>();
  let requests = 0;
  await page.route('**/' + vi, async route => {
    requests++;
    await held;
    await route.continue();
  });
  const listRequests = () => api.requests.filter(r => r.url.pathname === '/api/alpha/products');
  const row = (name: string) => page.getByRole('link', { name, exact: true });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const capture = async (step: string) => {
    await page.screenshot({ path: info.outputPath(step + '.png'), fullPage: true, animations: 'disabled' });
    await writeFile(info.outputPath(step + '.json'), JSON.stringify({
      host, browser: browser.version(), viewport: page.viewportSize(), step, vi, main,
      listQueries: listRequests().map(r => r.url.search),
      focus: await page.evaluate(() => ({tag:document.activeElement?.tagName, label:document.activeElement?.getAttribute('aria-label')})),
      dom: await page.locator('body').ariaSnapshot()
    }, null, 2));
  };
  let remembered;
  let oldPrevious;
  try {
    await page.goto('/alpha/product', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => requests).toBe(1);
    if (host === 'default') {
      await expect(row('ALPHA-one')).toBeVisible();
      await expect(button('Previous page')).toBeDisabled();
      await expect(button('Next page')).toBeEnabled();
      oldPrevious = await button('Previous page').elementHandle();
      await button('Next page').focus();
      await expect(button('Next page')).toBeFocused();
      remembered = await button('Next page').elementHandle();
      expect(listRequests()).toHaveLength(1);
    } else {
      await expect(row('ALPHA-one')).toHaveCount(0);
      expect(listRequests()).toHaveLength(0);
    }
    await capture('held');
  } finally { release(); }
  await expect(row('ALPHA-one')).toBeVisible();
  const next = button('Trang sau');
  const previous = button('Trang trước');
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  if (info.project.name === 'desktop') await expect(page.getByRole('combobox',{name:'Đang hiển thị',exact:true})).toBeVisible();
  if (host === 'default') {
    expect(await next.evaluate((e, prior) => e === prior, remembered)).toBe(true);
    expect(await previous.evaluate((e, prior) => e === prior, oldPrevious)).toBe(true);
    await expect(next).toBeFocused();
  } else {
    await next.focus();
    await expect(next).toBeFocused();
  }
  expect(listRequests()).toHaveLength(1);
  const served = {};
  for (const [file,response] of [[main,await receivedMain],[vi,await receivedVI]] as const) {
    expect(response.status()).toBe(200);
    const digest = sha(await response.body());
    expect(digest).toBe(sha(await readFile('dist/consumer/browser/'+file)));
    served[file] = digest;
  }
  await capture('ready');
  await next.press('Enter');
  await expect(row('ALPHA-21')).toBeVisible();
  expect(listRequests().at(-1)?.url.searchParams.get('pageNumber')).toBe('1');
  await expect(previous).toBeEnabled();
  await capture('second');
  await previous.focus();
  await expect(previous).toBeFocused();
  await previous.press('Enter');
  await expect(row('ALPHA-one')).toBeVisible();
  expect(listRequests().at(-1)?.url.searchParams.get('pageNumber')).toBe('0');
  await capture('first');
  expect(requests).toBe(1);
  await writeFile(info.outputPath('verified.json'), JSON.stringify({
    host, viewport:page.viewportSize(), chromium:browser.version(), served,
    heldCatalogRequests:requests, initialPageRequests:1, preservedNodesAndFocus:host==='default'?true:null,
    beforeRelease:host==='default'?'Material labels with focus':'no Product request yet',
    previous:'Trang trước', next:'Trang sau', keyboard:'Enter', pages:[0,1,0]
  },null,2));
});

for (const mode of ['create','update']) {
  test('Core dialog on ' + mode + ' keeps or discards only on choice', async ({ page, api }, info) => {
    const host = process.env.CANDIDATE_HOST;
    const to = mode === 'create' ? '/alpha/product' : '/alpha/product/one';
    const editor = mode === 'create' ? '/alpha/product/create' : '/alpha/product/one/update';
    const link = (name: string) => page.getByRole('link', { name, exact: true });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const field = page.getByRole('textbox', {name:'Tên sản phẩm'});
    const dialog = page.getByRole('dialog',{name:'Rời đi khi chưa lưu?',exact:true});
    const capture = async (state: string) => {
      const stage=mode+'-'+state;
      await page.screenshot({ path: info.outputPath(stage+'.png'), fullPage: true, animations: 'disabled' });
      await writeFile(info.outputPath(stage+'.json'), JSON.stringify({
        host, mode, state, viewport: page.viewportSize(), path: new URL(page.url()).pathname,
        dom: await page.locator('body').ariaSnapshot(),
        focus: await page.evaluate(() => ({tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.trim().slice(0,60)})),
        writes: api.requests.filter(r=>r.method!=='GET').length
      },null,2));
    };
    await page.goto('/alpha/product');
    if(mode==='update') await link('ALPHA-one').click();
    await link(mode==='create'?'Tạo mới':'Cập nhật').click();
    await expect(button('Lưu')).toBeVisible();
    await field.fill('Nháp thử');
    for (const choice of ['Ở lại','Bỏ thay đổi']) {
      await link('Quay lại').click();
      await expect(dialog).toBeVisible();
      const action=dialog.getByRole('button',{name:choice,exact:true});
      await action.focus();
      await expect(action).toBeFocused();
      await capture(choice==='Ở lại'?'stay':'discard');
      await action.press('Enter');
      await expect(dialog).toHaveCount(0);
      if(choice==='Ở lại'){
        await expect(page).toHaveURL(editor);
        await expect(field).toHaveValue('Nháp thử');
        await capture('kept');
      } else {
        await expect(page).toHaveURL(to);
        if(mode==='create') await expect(link('ALPHA-one')).toBeVisible();
        else await expect(link('Cập nhật')).toBeVisible();
        await capture('left');
      }
    }
    expect(api.requests.filter(r=>r.method!=='GET')).toHaveLength(0);
  });
}
