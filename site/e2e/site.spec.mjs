// Nghiệm thu site: mọi trang mở bằng deep link, bàn phím cho stepper/cây/tab, 390px không cuộn ngang, contrast ≥ 4.5:1.
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const raw = fs.readFileSync(path.join(dist, 'data.js'), 'utf8');
const data = JSON.parse(raw.slice(raw.indexOf('=') + 1).trim().replace(/;$/u, ''));
const explorerId = data.order.find(id => data.pages[id].layout === 'explorer');
const docId = data.order.find(id => data.pages[id].layout === 'doc' && data.pages[id].steps.length > 1);

/** Trả về các đoạn chữ có contrast dưới ngưỡng WCAG AA trong phạm vi selector. */
async function contrastFailures(page, scope = 'body') {
  return page.evaluate(selector => {
    const parse = value => {
      const match = /rgba?\(([^)]+)\)/u.exec(value);
      if (!match) return null;
      const parts = match[1].split(/[\s,/]+/u).filter(Boolean).map(Number);
      return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
    };
    const channel = value => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const luminance = color => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    const blend = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });
    const background = element => {
      const layers = [];
      for (let node = element; node; node = node.parentElement) {
        const color = parse(getComputedStyle(node).backgroundColor);
        if (color && color.a > 0) {
          layers.push(color);
          if (color.a >= 1) break;
        }
      }
      return layers.reverse().reduce((bottom, top) => blend(top, bottom), { r: 255, g: 255, b: 255, a: 1 });
    };
    const failures = [];
    const root = document.querySelector(selector);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      if (!node.textContent.trim() || seen.has(element)) continue;
      seen.add(element);
      if (element.closest('.visually-hidden, [hidden], noscript')) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || Number(style.opacity) === 0 || !element.getClientRects().length) continue;
      const bg = background(element);
      const fg = blend(parse(style.color), bg);
      const [light, dark] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
      const ratio = (light + 0.05) / (dark + 0.05);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      // Icon file (TS, <>, #) là đồ họa trang trí aria-hidden, lặp lại phần mở rộng trong tên file: không tính.
      if (element.closest('.ficon')) continue;
      if (ratio < (large ? 3 : 4.5)) failures.push(`${ratio.toFixed(2)} “${node.textContent.trim().slice(0, 40)}” <${element.tagName.toLowerCase()} class="${element.className}"> fg ${style.color} bg rgb(${[bg.r, bg.g, bg.b].map(Math.round).join(', ')})`);
    }
    return failures;
  }, scope);
}

/** Trang hiển thị (không lưu trữ) của một framework, theo thứ tự id. */
const stackPages = stack => data.order.filter(id => data.pages[id].stack === stack && !data.pages[id].archived).sort();

/**
 * Bấm lần lượt mọi thư mục trên sơ đồ và gom các trang đi tới được (panel chi tiết + “Áp dụng cho mọi thư mục”).
 * Thay cho danh sách “Tất cả trang” cũ: mọi trang phải tới được từ sơ đồ.
 */
async function mapReachable(page) {
  const ids = new Set();
  const nodes = page.locator('[data-node]');
  const count = await nodes.count();
  for (let index = 0; index < count; index++) {
    await nodes.nth(index).click();
    await expect(nodes.nth(index)).toHaveAttribute('aria-current', 'true');
    for (const id of await page.locator('#map-detail [data-page]').evaluateAll(links => links.map(link => link.dataset.page))) ids.add(id);
  }
  for (const id of await page.locator('.map-common [data-page]').evaluateAll(links => links.map(link => link.dataset.page))) ids.add(id);
  return [...ids].sort();
}

/** Mở ô tìm: trên mobile ô tìm nằm sau nút kính lúp. */
async function openSearch(page, testInfo) {
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Tìm trang' }).click();
  await expect(page.locator('#page-search')).toBeVisible();
}

async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

for (const id of data.order) {
  const info = data.pages[id];
  test(`${info.no} ${id}: deep link, không cuộn ngang, contrast`, async ({ page }, testInfo) => {
    const step = Math.min(2, info.steps.length);
    await page.goto(`#/${id}/buoc-${step}`);
    await expect(page.locator('h1')).toHaveText(info.title);
    await expect(page).toHaveTitle(new RegExp(info.no));
    const current = info.layout === 'explorer' ? `.ex-step.current[data-step="${step}"]` : `.doc-step.current[data-step="${step}"]`;
    await expect(page.locator(current)).toHaveCount(1);
    await expect(page).toHaveURL(new RegExp(`#/${id}/buoc-${step}$`));
    expect(await noHorizontalScroll(page), 'cuộn ngang ngoài khối code').toBe(true);
    if (testInfo.project.name === 'desktop') {
      expect(await contrastFailures(page)).toEqual([]);
      await page.evaluate(() => localStorage.setItem('bp-code-theme', '"dark"'));
      await page.reload();
      await expect(page.locator('.code-theme').first()).toHaveAttribute('data-code-theme', 'dark');
      expect(await contrastFailures(page, '.main')).toEqual([]);
    }
  });
}

test('Angular List liên kết ví dụ thẻ với quy tắc dùng chung', async ({ page }) => {
  await page.goto('#/bp-list/buoc-6');
  await expect(page.locator('#buoc-5 .code-lines')).toContainText('sdTableCellDef="code"');
  const card = page.locator('#buoc-6');
  const code = card.locator('.code-lines');
  await expect(code).toContainText('[sdTableRowMobileDef]="tableOption"');
  await expect(code).toContainText('MDM_PRODUCT_C_DETAIL');
  await expect(code).toContainText('[routerLink]="[product.id]"');
  await expect(code).toContainText('@if (!canOpenDetail)');
  const rules = card.getByRole('link', { name: /quy tắc chuyển đổi/iu });
  await expect(rules).toHaveAttribute('href', '#/ui-patterns/product-list/rules');
  await rules.click();
  await expect(page.locator('.u-matrix [data-rule="record"]')).toBeVisible();
  await expect(page.locator('.u-matrix [data-rule="open"]')).toBeVisible();
});

test('Angular Services đánh dấu đúng callback của ví dụ List', async ({ page }) => {
  await page.goto('#/bp-services/buoc-3');
  await expect(page.locator('.hl .tok')).toHaveText([
    "import { firstValueFrom } from 'rxjs';",
    'items: (_, req) => firstValueFrom(this.#productService.list(req)),',
  ]);
});

/** Vị trí tiêu đề trang so với header sticky và khung Explorer. */
async function titleLayout(page) {
  return page.evaluate(() => {
    const header = document.querySelector('.topbar').getBoundingClientRect();
    const title = document.querySelector('h1').getBoundingClientRect();
    const frame = document.querySelector('.ex');
    const left = document.querySelector('.ex-left');
    return {
      titleTop: Math.round(title.top),
      titleBottom: Math.round(title.bottom),
      headerBottom: Math.round(header.bottom),
      leftTop: left ? Math.round(left.getBoundingClientRect().top) : null,
      leftScrollTop: left ? left.scrollTop : 0,
      frameScrollTop: frame ? frame.scrollTop : 0,
      windowScrollY: Math.round(window.scrollY),
    };
  });
}

/** Phần tử nằm trọn trong vùng nhìn thấy: dưới header và trong khung cuộn chứa nó (nếu có). */
async function fullyVisible(locator) {
  return locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    let top = document.querySelector('.topbar').getBoundingClientRect().bottom;
    let bottom = window.innerHeight;
    for (let node = element.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (/(auto|scroll|hidden|clip)/u.test(style.overflowY) && node !== document.body && node !== document.documentElement) {
        const box = node.getBoundingClientRect();
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }
    return rect.top >= top - 1 && rect.bottom <= bottom + 1;
  });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1100, height: 640 }]) {
  test(`tiêu đề trang không bị cắt khi mở trang (${viewport.width}×${viewport.height})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'mobile có test riêng');
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    for (const id of data.order) {
      await page.goto(`#/${id}`);
      await expect(page.locator('h1')).toHaveText(data.pages[id].title);
      const layout = await titleLayout(page);
      expect(layout.frameScrollTop, `${id}: khung Explorer bị cuộn`).toBe(0);
      expect(layout.leftScrollTop, `${id}: cột bước bị cuộn khi mở trang`).toBe(0);
      expect(layout.windowScrollY, `${id}: trang bị cuộn khi mở trang`).toBe(0);
      expect(layout.titleTop, `${id}: tiêu đề nằm dưới header`).toBeGreaterThanOrEqual(layout.headerBottom);
      if (layout.leftTop !== null) expect(layout.titleTop, `${id}: tiêu đề bị cắt bởi cột bước`).toBeGreaterThanOrEqual(layout.leftTop);
      await expect.poll(() => fullyVisible(page.locator('h1')), { message: `${id}: tiêu đề không hiện đủ` }).toBe(true);
    }
  });
}

test('deep link tới bước cuối hiện đủ tiêu đề bước, không cuộn khung Explorer', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  if (testInfo.project.name === 'desktop') await page.setViewportSize({ width: 1280, height: 720 });
  for (const id of data.order) {
    const last = data.pages[id].steps.length;
    await page.goto(`#/${id}/buoc-${last}`);
    await expect(page.locator('h1')).toHaveText(data.pages[id].title);
    const head = data.pages[id].layout === 'explorer'
      ? page.locator(`#ex-step-head-${last}`)
      : page.locator(`#buoc-${last}-title`);
    await expect.poll(() => fullyVisible(head), { message: `${id}: bước ${last} không hiện đủ` }).toBe(true);
    expect((await titleLayout(page)).frameScrollTop, `${id}: khung Explorer bị cuộn`).toBe(0);
  }
});

test('← → giữ tiêu đề bước trong vùng nhìn thấy', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'phím dành cho desktop');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const id of data.order.filter(key => data.pages[key].layout === 'explorer')) {
    await page.goto(`#/${id}`);
    await page.locator('h1').click();
    for (let n = 2; n <= data.pages[id].steps.length; n++) {
      await page.keyboard.press('ArrowRight');
      await expect(page).toHaveURL(new RegExp(`#/${id}/buoc-${n}$`));
      await expect.poll(() => fullyVisible(page.locator(`#ex-step-head-${n}`)), { message: `${id}: bước ${n}` }).toBe(true);
    }
    expect((await titleLayout(page)).frameScrollTop, `${id}: khung Explorer bị cuộn`).toBe(0);
  }
});

/**
 * Vùng cuộn (overflow-x auto/scroll/hidden) có nội dung rộng hơn khung. Khối code, tab editor và cây ASCII
 * được phép cuộn ngang trong khối của nó (accessibility.md: code block dài cuộn trong khối).
 */
async function horizontalOverflow(page) {
  return page.evaluate(() => {
    const allowed = '.code-scroll, .ex-code, .ex-tabs, .hero-tree, .hero-compare-scroll';
    const out = [];
    for (const element of document.querySelectorAll('#app *')) {
      // .visually-hidden cố ý cắt nội dung 1px cho trình đọc màn hình.
      if (!element.getClientRects().length || element.closest(allowed) || element.closest('.visually-hidden')) continue;
      const style = getComputedStyle(element);
      // Tên file/đường dẫn dài cố ý cắt bằng dấu “…”: không phải cuộn ngang.
      if (style.textOverflow === 'ellipsis' || !/(auto|scroll|hidden|clip)/u.test(style.overflowX)) continue;
      if (element.scrollWidth > element.clientWidth + 1) out.push(`.${element.className} tràn ${element.scrollWidth - element.clientWidth}px`);
    }
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push('trang cuộn ngang');
    return out;
  });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1100, height: 720 }, { width: 960, height: 720 }, { width: 390, height: 844 }]) {
  test(`không cuộn ngang trên sơ đồ thư mục, cột bước, rail ở mọi bước (${viewport.width}px)`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'đã đặt viewport trong test');
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    for (const [stack, hash] of [['angular', '#/'], ['react', '#/nextjs'], ['nestjs', '#/nestjs']]) {
      await page.goto(hash);
      for (const node of data.maps[stack].nodes) {
        await page.locator(`[data-node="${node.id}"]`).click();
        await expect(page.locator('#map-detail-title')).toHaveText(node.title);
        expect(await horizontalOverflow(page), `sơ đồ ${stack} · ${node.id}`).toEqual([]);
      }
    }
    for (const id of data.order) {
      for (let n = 1; n <= data.pages[id].steps.length; n++) {
        await page.goto(`#/${id}/buoc-${n}`);
        await expect(page.locator('h1')).toHaveText(data.pages[id].title);
        expect(await horizontalOverflow(page), `${id} bước ${n}`).toEqual([]);
      }
    }
  });
}

test('font tự host: Be Vietnam Pro cho chữ, JetBrains Mono cho code, có subset tiếng Việt, không gọi host ngoài', async ({ page, baseURL }) => {
  const external = [];
  page.on('request', request => {
    if (!request.url().startsWith(baseURL) && !request.url().startsWith('data:')) external.push(request.url());
  });
  await page.goto(`#/${docId}`);
  await expect(page.locator('h1')).toHaveText(data.pages[docId].title);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    const family = selector => getComputedStyle(document.querySelector(selector)).fontFamily.split(',')[0].replace(/["']/gu, '').trim();
    const loaded = [...document.fonts].filter(face => face.status === 'loaded');
    return {
      body: family('.page-desc'),
      label: family('.section-label'),
      code: family('.code-lines'),
      // U+1EA0–1EF9: chữ Việt có dấu (ạ, ế, ữ…) nằm trong subset vietnamese.
      vietnameseSans: loaded.some(face => face.family.replace(/["']/gu, '') === 'Be Vietnam Pro' && /U\+1EA0/iu.test(face.unicodeRange)),
      vietnameseMono: [...document.fonts].some(face => face.family.replace(/["']/gu, '') === 'JetBrains Mono' && /U\+1EA0/iu.test(face.unicodeRange)),
      sansReady: document.fonts.check('16px "Be Vietnam Pro"', 'Tiếng Việt có dấu: ạ ế ữ'),
      monoReady: document.fonts.check('13px "JetBrains Mono"', 'const ữ = 1;'),
    };
  });
  expect(fonts).toEqual({
    body: 'Be Vietnam Pro',
    label: 'Be Vietnam Pro',
    code: 'JetBrains Mono',
    vietnameseSans: true,
    vietnameseMono: true,
    sansReady: true,
    monoReady: true,
  });
  expect(external, 'site gọi tài nguyên ngoài lúc chạy').toEqual([]);
});

test('trang chủ và trang không tồn tại', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/');
  await expect(page.locator('h1')).toContainText('Angular');
  expect(await mapReachable(page)).toEqual(stackPages('angular'));
  expect(await noHorizontalScroll(page)).toBe(true);
  expect(await contrastFailures(page)).toEqual([]);
  // “Bỏ qua tới nội dung” chuyển focus vào main, không đổi route.
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await expect(page).toHaveURL(/#\/$/u);
  await expect(page.locator('h1')).toContainText('Angular');
  await page.goto('#/khong-co');
  await expect(page.locator('h1')).toHaveText('Không tìm thấy trang');
});

test('tiêu đề không bị đóng khung lúc mở trang, vẫn nhận focus khi chuyển trang', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const title = () => page.evaluate(() => {
    const element = document.getElementById('page-title');
    return { focused: document.activeElement === element, focusVisible: element.matches(':focus-visible'), outline: getComputedStyle(element).outlineStyle };
  });
  // Mở bằng deep link: không đặt focus vào tiêu đề.
  await page.goto(`#/${docId}`);
  await expect(page.locator('#page-title')).toBeVisible();
  expect(await title()).toMatchObject({ focused: false });
  // Chuyển trang bằng bàn phím: tiêu đề nhận focus (trình đọc màn hình đọc tên trang) nhưng không vẽ viền.
  await page.locator('.crumbs a').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/$/u);
  await expect(page.locator('#page-title')).toBeFocused();
  expect(await title()).toEqual({ focused: true, focusVisible: true, outline: 'none' });
  await page.locator('#map-detail a.topic-card').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(/#\/$/u);
  await expect(page.locator('#page-title')).toBeFocused();
  expect(await title()).toEqual({ focused: true, focusVisible: true, outline: 'none' });
  // Tải lại trang: lại là lần mở đầu, không đặt focus.
  await page.reload();
  await expect(page.locator('#page-title')).toBeVisible();
  expect(await title()).toMatchObject({ focused: false });
});

test('phím ← → đổi bước, bỏ qua khi đang gõ', async ({ page }) => {
  for (const id of [explorerId, docId]) {
    await page.goto(`#/${id}`);
    await page.locator('h1').click();
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(new RegExp(`#/${id}/buoc-2$`));
    await page.keyboard.press('ArrowLeft');
    await expect(page).toHaveURL(new RegExp(`#/${id}/buoc-1$`));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#page-search').fill('abc');
  await page.locator('#page-search').press('ArrowRight');
  await expect(page).toHaveURL(new RegExp(`#/${docId}/buoc-1$`));
});

test('cây thư mục ARIA và tab dùng được bằng bàn phím', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'cây thư mục thành dropdown dưới 1100px');
  await page.goto(`#/${explorerId}`);
  const tree = page.getByRole('tree');
  const items = tree.getByRole('treeitem');
  await items.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  // Tới file cuối cùng và mở bằng Enter.
  await page.keyboard.press('End');
  const last = items.last();
  await expect(last).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  const tabs = page.getByRole('tab');
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toHaveCount(1);
  const count = await tabs.count();
  expect(count).toBeGreaterThanOrEqual(2);
  // ← → trên tablist đổi tab đang mở; Delete đóng tab.
  await page.locator('[role="tab"][aria-selected="true"]').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(tabs).toHaveCount(count - 1);
  // Accordion bước có aria-expanded.
  await expect(page.locator('.ex-step-head[aria-expanded="true"]')).toHaveCount(1);
  // ← → không đổi bước khi focus trong cây.
  await items.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(new RegExp(`#/${explorerId}/buoc-1$`));
});

test('checklist và theme code được lưu', async ({ page }) => {
  const id = data.order.find(key => data.pages[key].checklist);
  await page.goto(`#/${id}`);
  const first = page.locator('[data-check="0"]');
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-theme-set="light"]:visible').first().click();
  await page.reload();
  await expect(page.locator('[data-check="0"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.checklist-count')).toHaveText(`1/${data.pages[id].checklist.items.length}`);
  await expect(page.locator('.code-theme').first()).toHaveAttribute('data-code-theme', 'light');
});

test('tìm trang không cần gõ dấu', async ({ page }, testInfo) => {
  await page.goto('#/');
  await openSearch(page, testInfo);
  await page.locator('#page-search').fill('phan quyen');
  const visible = page.locator('.search-results li');
  await expect(visible.filter({ hasText: 'Phân quyền: G/C/A' })).toHaveCount(1);
  expect(await visible.count()).toBeLessThan(data.order.length);
  // Kết quả kèm thư mục chứa trang trên sơ đồ.
  await expect(visible.filter({ hasText: 'Phân quyền: G/C/A' })).toContainText(data.pages['bp-permission'].place.path);
  await page.locator('#page-search').fill('khong co trang nay');
  await expect(page.locator('.search-empty')).toBeVisible();
  // ↓ vào kết quả, Escape đóng danh sách và trả focus về ô tìm.
  await page.locator('#page-search').fill('phan quyen');
  await page.locator('#page-search').press('ArrowDown');
  await expect(page.locator('.search-results a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.search-panel')).toBeHidden();
  await expect(page.locator('#page-search')).toBeFocused();
  // Enter mở kết quả đầu tiên và đóng ô tìm.
  await page.locator('#page-search').fill('phan quyen');
  const first = await page.locator('.search-results a').first().getAttribute('data-nav');
  await page.locator('#page-search').press('Enter');
  // Trang Explorer tự thêm /buoc-1 vào URL khi mở.
  await expect(page).toHaveURL(new RegExp(`#/${first}(/buoc-1)?$`));
  await expect(page.locator('#page-search')).toHaveValue('');
});

test('sơ đồ thư mục: bấm thư mục, chọn công việc, đọc chủ đề rồi quay về đúng thư mục', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/');
  const map = data.maps.angular;
  // Mở trang chủ: thư mục bắt đầu được chọn sẵn.
  await expect(page.locator(`[data-node="${map.start}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-node][aria-current]')).toHaveCount(1);
  const node = map.nodes.find(item => item.id !== map.start && item.pages.length > 1);
  await page.locator(`[data-node="${node.id}"]`).click();
  await expect(page.locator('#map-detail-title')).toHaveText(node.title);
  await expect(page.locator('#map-detail .map-detail-path code')).toHaveText(node.fullPath);
  expect(await page.locator('#map-detail [data-page]').evaluateAll(links => links.map(link => link.dataset.page))).toEqual(node.pages);
  await expect(page.locator('#map-detail .codeblock')).toHaveCount(1);
  await expect(page.locator('#map-detail .source-link a')).toHaveAttribute('href', node.source.href);
  if (testInfo.project.name === 'mobile') {
    // Panel nằm dưới cây: bấm xong phải thấy ngay tiêu đề chi tiết.
    await expect.poll(() => fullyVisible(page.locator('#map-detail-title'))).toBe(true);
  }
  // Công việc thay panel bằng danh sách chủ đề theo thứ tự, bỏ chọn thư mục.
  const job = data.homes.angular.jobs[0];
  await page.locator('[data-job="0"]').click();
  await expect(page.locator('[data-job="0"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-node][aria-current]')).toHaveCount(0);
  await expect(page.locator('#map-detail-title')).toHaveText(job.title);
  expect(await page.locator('#map-detail [data-page]').evaluateAll(links => links.map(link => link.dataset.page))).toEqual(job.pages);
  // ↑ ↓ di chuyển giữa các thư mục.
  await page.locator('[data-node]').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-node]').nth(1)).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('[data-node]').last()).toBeFocused();
  // Đọc một chủ đề: breadcrumb chỉ thư mục; quay về sơ đồ chọn lại đúng thư mục đó.
  const target = node.pages.find(id => data.pages[id].place.node === node.id);
  await page.locator(`[data-node="${node.id}"]`).click();
  await page.locator(`#map-detail [data-page="${target}"]`).click();
  await expect(page).toHaveURL(new RegExp(`#/${target}(/buoc-1)?$`));
  await expect(page.locator('.doc-header .crumb-path')).toHaveText(node.fullPath);
  await page.locator('.doc-header').getByRole('link', { name: '← Sơ đồ thư mục' }).click();
  await expect(page).toHaveURL(/#\/$/u);
  await expect(page.locator(`[data-node="${node.id}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#map-detail-title')).toHaveText(node.title);
});

test('sơ đồ thư mục: chữ lấy từ Markdown, code của thư mục khớp block nguồn', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [stack, hash] of [['angular', '#/'], ['react', '#/nextjs'], ['nestjs', '#/nestjs']]) {
    await page.goto(hash);
    for (const node of data.maps[stack].nodes) {
      await page.locator(`[data-node="${node.id}"]`).click();
      const file = node.file.page ? data.pages[node.file.page].files[node.file.key] : data.maps[stack].files[node.file.key];
      const [from, to] = node.range ?? [1, file.code.split('\n').length];
      // Đúng đoạn dòng của block, số dòng giữ theo block gốc.
      await expect(page.locator('#map-detail .code-line').first()).toHaveAttribute('data-line', String(from));
      await expect(page.locator('#map-detail .code-line').last()).toHaveAttribute('data-line', String(to));
      await expect(page.locator('#map-detail .code-note')).toContainText(file.source.file);
      expect(node.source.file.startsWith(stack + '/'), `${stack} · ${node.id}: nguồn sai framework`).toBe(true);
    }
  }
});

test('Next.js home, search, legacy URL, TSX and Markdown links', async ({ page }, testInfo) => {
  await page.goto('#/');
  const reactTab = page.getByRole('link', { name: 'Next.js', exact: true });
  await reactTab.click();
  await expect(page).toHaveURL(/#\/nextjs$/);
  await expect(page.locator('h1')).toContainText('Xây dựng ứng dụng Next.js');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/react');
  await expect(page.locator('h1')).toContainText('Xây dựng ứng dụng Next.js');
  await expect(reactTab).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.version-chips')).toContainText('Next.js ' + data.versions.next);
  // Sơ đồ Next.js dẫn tới đúng các trang Next.js đang hiển thị: không có SPA đã lưu trữ, không có trang Angular.
  const reachable = await mapReachable(page);
  expect(reachable).toEqual(stackPages('react'));
  expect(reachable).not.toContain('react-spa');
  expect(reachable.filter(id => id.startsWith('bp-'))).toEqual([]);
  expect(await noHorizontalScroll(page)).toBe(true);
  expect(await contrastFailures(page)).toEqual([]);
  await openSearch(page, testInfo);
  await page.locator('#page-search').fill('vite react router');
  await expect(page.locator('.search-results [data-nav="react-spa"]')).toHaveCount(0);
  await page.locator('#page-search').fill('hydration');
  await page.locator('[data-nav="next-rendering"]').click();
  await expect(page.locator('.gh-link')).toHaveAttribute('href', /react\/nextjs\/rendering\.md$/);
  await expect(page.locator('.ex-code')).toContainText('productQuery');
  await expect(page.locator('section[aria-labelledby="verify-next-rendering"]')).toContainText('validation/nextjs-consumer');
  await expect(page.locator('main')).not.toContainText('angular-foundation');
  await page.getByRole('link', { name: 'Angular', exact: true }).click();
  await expect(page.locator('h1')).toContainText('Angular');
  await expect(page.locator('#page-search')).toHaveValue('');
  await expect(page.locator('[data-node]')).toHaveCount(data.maps.angular.nodes.length);
  // Đổi framework thì tìm kiếm chỉ trả trang của framework đó.
  await openSearch(page, testInfo);
  await page.locator('#page-search').fill('route');
  await expect(page.locator('.search-results a').first()).toBeVisible();
  for (const id of await page.locator('.search-results a').evaluateAll(links => links.map(link => link.dataset.nav))) {
    expect(data.pages[id].stack, id).toBe('angular');
  }
  await page.goto('#/next-actions/buoc-2');
  await expect(reactTab).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.ex-code')).toContainText('initialName');
  await expect(page.locator('.doc-header a')).toHaveAttribute('href', '#/nextjs');
});

test('React SPA links to its own consumer and source', async ({ page }) => {
  await page.goto('#/react-spa');
  await expect(page.locator('.ex-code')).toContainText('createBrowserRouter');
  const verification = page.locator('section[aria-labelledby="verify-react-spa"]');
  await expect(verification).toContainText('validation/react-spa');
  await expect(verification).toContainText('Vite ' + data.versions.vite);
  await expect(verification).not.toContainText('nextjs-consumer');
  await expect(page.locator('.gh-link')).toHaveAttribute('href', /react\/spa\/README\.md$/);
});

test('NestJS has its own sources, runtime versions, search and consumer', async ({ page }, testInfo) => {
  await page.goto('#/');
  const tab = page.getByRole('link', { name: 'NestJS', exact: true });
  await tab.click();
  await expect(page).toHaveURL(/#\/nestjs$/);
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('h1')).toHaveText('Xây dựng API với NestJS');
  await expect(page.locator('.gh-link')).toHaveAttribute('href', /nestjs\/README\.md$/);
  await expect(page.locator('.version-chips')).toContainText('NestJS ' + data.versions.nest);
  await expect(page.locator('.version-chips')).toContainText('PostgreSQL ' + data.versions.postgres);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await mapReachable(page)).toEqual(stackPages('nestjs'));
  expect(await noHorizontalScroll(page)).toBe(true);
  expect(await contrastFailures(page)).toEqual([]);
  await openSearch(page, testInfo);
  await page.locator('#page-search').fill('duyet don');
  await page.locator('[data-nav="nest-sales"]').click();
  await expect(page.locator('.ex-code')).toContainText('sales_orders');
  await expect(page.locator('.doc-header a')).toHaveAttribute('href', '#/nestjs');
  await expect(page.locator('[aria-labelledby="verify-nest-sales"]')).toContainText('validation/nestjs-consumer');
  await expect(page.locator('main')).not.toContainText('angular-foundation');
  await expect(page.locator('.gh-link')).toHaveAttribute('href', /nestjs\/sales\.md$/);
});

test('AI templates display and download the exact Markdown from their track', async ({ page }) => {
  for (const id of ['bp-ai', 'next-ai', 'nest-ai']) {
    await page.goto('#/' + id + '/buoc-2');
    const file = data.pages[id].files.agents;
    const source = fs.readFileSync(path.resolve(dist, '../..', file.source.file), 'utf8').replaceAll('\r\n', '\n');
    expect(file.code + '\n').toBe(source);
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Tải AGENTS.md' }).click();
    const result = await download;
    expect(result.suggestedFilename()).toBe('AGENTS.md');
    expect(fs.readFileSync(await result.path(), 'utf8')).toBe(source);
    await expect(page.locator('.codeblock .copy-button')).toHaveAttribute('data-copy', id + ':agents');
    await expect(page.locator('.codeblock')).toContainText('docs/blueprint/');
    expect(await noHorizontalScroll(page)).toBe(true);
  }
});

test('NestJS Explorer links Product, outbox, ESLint and the two archive clients', async ({ page }) => {
  for (const [id, step, source] of [
    ['nest-tree', 1, 'order.policy.ts'], ['nest-product-data', 4, 'function detail'],
    ['nest-product-data', 7, 'this.rows.updateVersioned'], ['nest-product-data', 8, 'CREATE TABLE "action-history"'],
    ['nest-product', 5, 'VerifiedPermissionGuard'], ['nest-product', 4, 'this.stock.hasAvailable'], ['nest-operations', 6, 'await client.send(event)'],
    ['nest-operations', 8, 'gcr.io/distroless/nodejs24-debian13:nonroot'], ['nest-operations', 9, 'USER 65532:65532'],
    ['nest-operations', 10, "@Get('ready')"], ['nest-product-data', 9, 'ProductReceiptAge'], ['nest-product-data', 10, 'pruneReceipts'],
    ['nest-http', 7, 'poolTimeouts'], ['nest-persistence', 6, 'hasMore'], ['nest-identity', 5, 'IS_PUBLIC'],
    ['nest-lint', 4, 'blueprint/module-boundaries'], ['next-rendering', 5, 'Xác nhận xóa sản phẩm'],
    ['bp-services', 6, 'this.http.delete<void>'],
  ]) {
    await page.goto('#/' + id + '/buoc-' + step);
    await expect(page.locator('.ex-code')).toContainText(source);
    await expect(page.locator('.ex-step.current')).toHaveAttribute('data-step', String(step));
  }
});

test('Explorer hiện sơ đồ luồng và làm sáng đúng phần tử của từng bước', async ({ page }) => {
  test.setTimeout(120_000);
  const explorers = data.order.filter(id => data.pages[id].layout === 'explorer');
  expect(explorers.some(id => data.pages[id].hero?.type === 'flow')).toBe(true);
  for (const id of explorers) {
    const info = data.pages[id];
    await page.goto(`#/${id}/buoc-1`);
    await expect(page.locator('h1')).toHaveText(info.title);
    if (info.hero?.type !== 'flow') {
      await expect(page.locator('.ex-flow'), id).toHaveCount(0);
      continue;
    }
    await expect(page.locator('.ex-flow li b')).toHaveText(info.hero.items.map(item => item.t));
    // Bấm lần lượt từng bước ngay trong trang và ghi lại index các chặng đang sáng.
    const lit = await page.evaluate(() => [...document.querySelectorAll('.ex-step-head')].map(head => {
      head.click();
      return [...document.querySelectorAll('.ex-flow li.on')].map(item => Number(item.dataset.heroIndex));
    }));
    expect(lit, id).toEqual(info.steps.map(step => [...step.focus].sort((a, b) => a - b)));
  }
});

test('Explorer: Bước trước / Bước sau, nhãn bước nằm trọn trong khung code', async ({ page }) => {
  test.setTimeout(60_000);
  const id = data.order.find(key => data.pages[key].layout === 'explorer' && data.pages[key].steps.some(step => step.lines.length && Math.min(...step.lines) > 15));
  const info = data.pages[id];
  await page.goto(`#/${id}`);
  const previous = page.getByRole('button', { name: 'Bước trước' });
  const next = page.getByRole('button', { name: 'Bước sau' });
  await expect(previous).toHaveAttribute('aria-disabled', 'true');
  for (const step of info.steps) {
    await expect(page.locator('.ex-status-step')).toHaveText(`Bước ${step.n}/${info.steps.length}: ${step.title}`);
    if (step.lines.length) {
      const [lens, frame] = await Promise.all([page.locator('.ex-code .lens').boundingBox(), page.locator('.ex-code').boundingBox()]);
      expect(lens.y, `bước ${step.n}: nhãn bị cắt phía trên`).toBeGreaterThanOrEqual(frame.y);
      expect(lens.y + lens.height, `bước ${step.n}: nhãn nằm dưới khung`).toBeLessThanOrEqual(frame.y + frame.height);
    }
    if (step.n < info.steps.length) await next.click();
  }
  // Ở bước cuối nút vẫn giữ focus và không đổi bước.
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#/${id}/buoc-${info.steps.length}$`));
});

test('ngắt dòng code được lưu và bỏ cuộn ngang trong khối code', async ({ page }) => {
  await page.goto(`#/${explorerId}`);
  const toggle = page.locator('[data-wrap-toggle]').first();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.goto('#/nest-sales');
  await expect(page.locator('h1')).toHaveText(data.pages['nest-sales'].title);
  await expect(page.locator('[data-wrap-toggle]').first()).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.ex-code').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
});

test('code không dùng ligature: === hiện đúng ba ký tự', async ({ page }) => {
  await page.goto('#/nest-sales');
  expect(await page.locator('.ex-code .code-lines code').evaluate(element => getComputedStyle(element).fontVariantLigatures)).toBe('none');
});

test('ảnh Signals ghi rõ thứ tự nút cũ bên cạnh hình minh họa', async ({ page }) => {
  await page.goto('#/bp-signals');
  const figure = page.locator('.demo-figure');
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator('.badge.stale')).toHaveText('Ảnh cũ');
  const caption = figure.locator('.figure-caption');
  await expect(caption).toContainText('Thêm hàng');
  await expect(caption).toContainText('Focus số lượng');
  await expect(caption).toBeInViewport();
});

test('ảnh minh họa đủ lớn để ghim không đè nhau, số trong chú thích đọc được', async ({ page }) => {
  for (const id of data.order.filter(key => data.pages[key].hero?.type === 'shot')) {
    await page.goto(`#/${id}`);
    await expect(page.locator('h1')).toHaveText(data.pages[id].title);
    // Chỉ một hình: trước đây desktop thu hình vào rail 250px.
    await expect(page.locator('.hero-shot')).toHaveCount(1);
    expect(await contrastFailures(page, '.hero')).toEqual([]);
    if (page.viewportSize().width < 1000) continue;
    const pins = await page.locator('.hero-shot .pin').evaluateAll(items => items.map(item => item.getBoundingClientRect()).map(({ x, y, width }) => ({ x, y, width })));
    for (const [index, pin] of pins.entries()) {
      for (const other of pins.slice(index + 1)) expect(Math.hypot(pin.x - other.x, pin.y - other.y), `${id}: ghim đè nhau`).toBeGreaterThanOrEqual(pin.width);
    }
  }
});
