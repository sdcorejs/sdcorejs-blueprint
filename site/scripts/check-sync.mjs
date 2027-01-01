// npm run check:sync — kiểm 10 quy tắc "Đồng bộ Markdown ↔ UI" trong AGENTS.md.
// npm run sync:accept — sau khi đã rà trang site theo Markdown mới, ghi lại dấu (locks) vào page-map.json.
import { readPatterns } from './lib/ui-patterns.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { normaliseProse, sectionListItems } from './lib/markdown.mjs';
import {
  CALLOUT_KINDS, CHECKLIST_HEADINGS, HERO_TYPES, LAYOUTS, LINT_STATUS,
  anchorText, contentDir, docsRoots, exampleKey, exampleIndex, versions, loadDocs, loadSite, mapDependencies, mapFile, pageDependencies, pageMapFile,
  resolveAnchor, resolveFile, siteDir, splitRef,
} from './lib/model.mjs';

const accept = process.argv.includes('--accept');
const skipLocks = process.argv.includes('--no-locks');
const onlyPage = process.argv.find(arg => arg.startsWith('--page='))?.slice('--page='.length) ?? null;
const docs = loadDocs();
const examples = exampleIndex(docs);
const { pageMap, contents, homes, maps } = loadSite();
versions();
const errors = [];
const label = id => {
  const page = pageMap.pages[id];
  return page ? `${page.no} ${id} (#/${id})` : id;
};
const fail = (id, where, message) => errors.push({ id, where, message });

const word = list => new RegExp(`(?<!\\p{L})(${list.join('|')})(?!\\p{L})`, 'iu');
const MUST_WORDS = word(['must', 'phải', 'bắt buộc']);
const SHOULD_WORDS = word(['should', 'nên', 'ưu tiên', 'mặc định']);
const FORBID_WORDS = word(['không', 'tránh', 'cấm', 'chặn']);
const VERSION_LITERAL = /\b(angular|nestjs|@sdcorejs\/nestjs|postgresql|typescript|react|next(?:\.js)?|core|@sdcorejs\/angular)\s*v?\d+\.\d+/iu;

function checkRef(id, where, ref) {
  if (!ref) return fail(id, where, 'thiếu `ref` tới file#heading trong Markdown (quy tắc 3)');
  const page = pageMap.pages[id];
  if (page && !ref.startsWith((page.stack ?? 'angular') + '/')) fail(id, where, 'nguồn sai framework: ' + ref);
  const resolved = resolveAnchor(docs, ref);
  if (resolved.error) fail(id, where, `${ref}: ${resolved.error} (quy tắc 4)`);
}

/** Quote must appear in the referenced Markdown section (quy tắc 3, 6). */
function checkQuote(id, where, ref, quote, words, kindLabel) {
  if (!quote) return fail(id, where, `${kindLabel} cần \`quote\` trích nguyên văn từ Markdown (quy tắc 3, 6)`);
  const text = anchorText(docs, ref);
  if (text === null) return;
  if (!normaliseProse(text).includes(normaliseProse(quote))) {
    fail(id, where, `quote không có trong ${ref}: “${quote}” (quy tắc 3, 6)`);
  } else if (words && !words.test(quote)) {
    fail(id, where, `quote cho ${kindLabel} phải là câu ${kindLabel === 'MUST' ? 'MUST/phải/bắt buộc' : kindLabel === 'SHOULD' ? 'SHOULD/nên' : 'cấm (không/tránh)'}: “${quote}”`);
  }
}

function walkStrings(value, visit, trail = '') {
  if (typeof value === 'string') visit(value, trail);
  else if (Array.isArray(value)) value.forEach((item, index) => walkStrings(item, visit, `${trail}[${index}]`));
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) walkStrings(item, visit, trail ? `${trail}.${key}` : key);
}

// ---- Bản đồ trang và nhóm --------------------------------------------------------------------
const groupedIds = pageMap.groups.flatMap(group => group.pages);
for (const id of Object.keys(pageMap.pages)) {
  if (!groupedIds.includes(id)) fail(id, 'page-map.groups', 'trang không thuộc nhóm nào');
}
for (const id of groupedIds) {
  if (!pageMap.pages[id]) fail(id, 'page-map.groups', 'nhóm trỏ tới trang không có trong page-map.pages');
}
for (const file of fs.readdirSync(path.join(contentDir, 'pages'))) {
  const id = file.replace(/\.json$/u, '');
  if (!pageMap.pages[id]) fail(id, `site/content/pages/${file}`, 'nội dung không có trong page-map.pages');
}

// Quy tắc 4: mọi file Markdown đều có trang hoặc khai báo hidden kèm lý do.
const mappedFiles = new Set();
try {
  const { locks } = readPatterns(docs, pageMap.uiPatterns);
  for (const file of Object.keys(locks)) mappedFiles.add(file);
  const stored = pageMap.uiPatterns.locks ?? {};
  if (accept) pageMap.uiPatterns.locks = locks;
  else if (!skipLocks) {
    for (const file of new Set([...Object.keys(locks), ...Object.keys(stored)])) {
      if (stored[file] !== locks[file]) fail('ui-patterns', file, 'nguồn UI Patterns đã đổi, rà trang rồi chạy npm run sync:accept (quy tắc 1)');
    }
  }
} catch (error) {
  fail('ui-patterns', 'page-map.uiPatterns', error.message);
}
for (const page of Object.values(pageMap.pages)) for (const ref of page.sources ?? []) mappedFiles.add(splitRef(ref).file);
for (const hidden of pageMap.hidden ?? []) {
  if (!hidden.reason) fail('page-map', `hidden ${hidden.file}`, 'thiếu lý do');
  if (!docs.has(hidden.file)) fail('page-map', `hidden ${hidden.file}`, 'file không tồn tại');
  mappedFiles.add(hidden.file);
}
for (const file of docs.keys()) {
  if (!mappedFiles.has(file)) fail('page-map', file, 'file Markdown chưa có trang trong page-map.json và không khai báo hidden (quy tắc 4)');
}

// Quy tắc 5: excerpt phải là đoạn liên tục của block example cùng path.
for (const doc of docs.values()) {
  for (const block of doc.blocks.filter(item => item.marker?.kind === 'excerpt')) {
    const canonical = examples.get(exampleKey(doc.file.split('/')[0], block.marker.path))?.[0];
    if (!canonical) fail('markdown', `${doc.file}:${block.line}`, `excerpt ${block.marker.path} không có block example gốc`);
    else if (!canonical.block.code.includes(block.code.trim())) {
      fail('markdown', `${doc.file}:${block.line}`, `excerpt ${block.marker.path} không còn khớp block example ở ${canonical.doc.file}:${canonical.block.line}`);
    }
  }
}

for (const group of pageMap.groups) {
  for (const id of group.pages) {
    if ((group.stack ?? 'angular') !== (pageMap.pages[id]?.stack ?? 'angular')) fail(id, group.id, 'nhóm sai framework');
  }
}
for (const [key, entries] of examples) {
  if (entries.length !== 1) fail('markdown', key, 'trùng block example trong một framework');
}
const images = pageMap.images ?? {};

for (const [id, page] of Object.entries(pageMap.pages)) {
  const stack = page.stack ?? 'angular';
  const lintFile = stack + '/conventions/eslint.md';
  const eslintDoc = docs.get(lintFile);
  if (!docsRoots.includes(stack)) fail(id, 'stack', 'framework không hợp lệ');
  const content = contents.get(id);
  if (!content) { fail(id, `site/content/pages/${id}.json`, 'thiếu file nội dung'); continue; }
  if (!LAYOUTS.includes(page.layout)) fail(id, 'layout', `layout phải là ${LAYOUTS.join('/')}`);
  if (!page.sources?.length) fail(id, 'sources', 'trang phải có ít nhất một nguồn Markdown (quy tắc 4)');
  for (const ref of page.sources ?? []) checkRef(id, 'sources', ref);

  // Quy tắc 5: code lấy từ Markdown; file minh họa phải khai báo illustrative.
  const files = {};
  for (const [key, entry] of Object.entries(page.files ?? {})) {
    const resolved = resolveFile(docs, examples, entry, stack);
    if (resolved.error) { fail(id, `files.${key}`, resolved.error + ' (quy tắc 5)'); continue; }
    files[key] = resolved;
    const listed = (page.illustrative ?? []).includes(key);
    if (resolved.kind === 'illustrative' && !listed) fail(id, `files.${key}`, 'file minh họa phải nằm trong danh sách illustrative (quy tắc 5)');
    if (resolved.kind !== 'illustrative' && listed) fail(id, `files.${key}`, 'file lấy từ Markdown không được khai báo illustrative');
    if (resolved.kind === 'role') checkRef(id, `files.${key}.ref`, entry.ref);
  }
  for (const key of page.illustrative ?? []) if (!page.files?.[key]) fail(id, 'illustrative', `${key} không có trong files`);

  // Quy tắc 7: checklist lấy từ Nghiệm thu / Kiểm tra trước bàn giao.
  if (page.checklist) {
    const resolved = resolveAnchor(docs, page.checklist);
    if (resolved.error) fail(id, 'checklist', `${page.checklist}: ${resolved.error}`);
    else if (!resolved.heading || !CHECKLIST_HEADINGS.includes(resolved.heading.text)) {
      fail(id, 'checklist', `${page.checklist} phải là mục “${CHECKLIST_HEADINGS.join('” hoặc “')}” (quy tắc 7)`);
    } else if (!sectionListItems(resolved.doc, resolved.heading.slug).length) {
      fail(id, 'checklist', `${page.checklist} không có mục nào (quy tắc 7)`);
    }
  }
  if (content.checklist) fail(id, 'content.checklist', 'checklist không được viết tay trong nội dung trang; khai báo page-map.checklist (quy tắc 7)');

  // Quy tắc 9: ảnh có nguồn và ngày chụp.
  const usedImages = new Set();
  if (content.hero?.img) usedImages.add(content.hero.img);
  if (content.demo?.img) usedImages.add(content.demo.img);
  for (const step of content.steps ?? []) if (step.img) usedImages.add(step.img);
  for (const src of usedImages) {
    const meta = images[src];
    if (!meta) { fail(id, src, 'ảnh chưa khai báo trong page-map.images (quy tắc 9)'); continue; }
    if (!meta.source || !/^\d{4}-\d{2}-\d{2}$/u.test(meta.capturedAt ?? '')) fail(id, src, 'ảnh phải có source và capturedAt YYYY-MM-DD (quy tắc 9)');
    if (!fs.existsSync(path.join(siteDir, src))) fail(id, src, 'không có file ảnh');
  }

  // Nội dung trang.
  if (!Array.isArray(content.tldr) || content.tldr.length !== 3) fail(id, 'tldr', 'cần đúng 3 ý nhớ');
  if (content.hero && !HERO_TYPES.includes(content.hero.type)) fail(id, 'hero.type', `phải là ${HERO_TYPES.join('/')}`);
  if (!content.steps?.length) fail(id, 'steps', 'trang cần ít nhất một bước');
  (content.steps ?? []).forEach((step, index) => {
    const where = `bước ${index + 1} “${step.title}”`;
    checkRef(id, where, step.ref);
    if (step.must) checkQuote(id, `${where} · MUST`, step.ref, step.must.quote, MUST_WORDS, 'MUST');
    if (step.should) checkQuote(id, `${where} · SHOULD`, step.ref, step.should.quote, SHOULD_WORDS, 'SHOULD');
    if (step.file) {
      const file = files[step.file];
      if (!page.files?.[step.file]) fail(id, where, `file ${step.file} không có trong page-map.files`);
      else if (file?.code) {
        const count = file.code.split('\n').length;
        for (const line of [...(step.lines ?? []), ...(step.range ?? [])]) {
          if (!Number.isInteger(line) || line < 1 || line > count) fail(id, where, `dòng ${line} nằm ngoài ${step.file} (${count} dòng) — code Markdown đã đổi?`);
        }
      }
    } else if (page.layout === 'explorer') fail(id, where, 'bước của layout Explorer phải mở một file');
    for (const focus of step.focus ?? []) {
      if (!content.hero?.items?.[focus]) fail(id, where, `focus ${focus} không có trong hero.items`);
    }
    (step.callouts ?? []).forEach((callout, position) => {
      const at = `${where} · callout ${position + 1}`;
      if (!CALLOUT_KINDS.includes(callout.kind)) fail(id, at, `kind phải là ${CALLOUT_KINDS.join('/')}`);
      const ref = callout.ref ?? step.ref;
      checkRef(id, at, ref);
      if (callout.kind === 'warn') checkQuote(id, `${at} · Tránh`, ref, callout.quote, FORBID_WORDS, 'Tránh');
    });
  });
  for (const key of ['do', 'dont']) {
    const item = content[key];
    if (!item) { fail(id, key, 'thiếu Đúng/Sai'); continue; }
    checkRef(id, key, item.ref);
    if (key === 'dont') checkQuote(id, 'Sai', item.ref, item.quote, FORBID_WORDS, 'Tránh');
  }

  // Quy tắc 8: rule ESLint hiển thị phải có trong eslint.md.
  const rules = [...(content.lint ?? []).filter(item => item.status !== 'external').map(item => item.rule), content.dont?.rule].filter(Boolean);
  for (const item of content.lint ?? []) {
    if (!LINT_STATUS.includes(item.status)) fail(id, `lint ${item.rule}`, `status phải là ${LINT_STATUS.join('/')}`);
    if (item.status !== 'external' && !item.rule) fail(id, 'lint', 'mục lint cần tên rule');
  }
  for (const rule of rules) {
    if (!eslintDoc?.text.includes(rule)) fail(id, `lint ${rule}`, 'rule không có trong ' + lintFile + ' (quy tắc 8)');
  }

  // Quy tắc 10: phiên bản lấy từ validation/, không viết cứng.
  walkStrings(content, (text, trail) => {
    if (VERSION_LITERAL.test(text)) fail(id, trail, `phiên bản viết cứng “${text.match(VERSION_LITERAL)[0]}”; dùng biến phiên bản của framework (quy tắc 10)`);
  });

  // Quy tắc 1: Markdown đổi thì trang phải được rà lại trong cùng PR.
  const { locks: current, origins } = pageDependencies(docs, examples, id, page, content);
  if (skipLocks) {
    // Chỉ dùng khi đang soạn trang; CI luôn kiểm dấu.
  } else if (!accept) {
    const stored = page.locks ?? {};
    for (const [key, value] of Object.entries(current)) {
      if (!stored[key]) fail(id, origins[key], 'nguồn mới chưa được ghi dấu; rà trang rồi chạy npm run sync:accept (quy tắc 1)');
      else if (stored[key] !== value) {
        fail(id, origins[key], `${key.startsWith('section:') ? 'nội dung Markdown' : 'code mẫu'} đã đổi so với lần đồng bộ trước; cập nhật trang rồi chạy npm run sync:accept (quy tắc 1)`);
      }
    }
    for (const key of Object.keys(stored)) if (!(key in current)) fail(id, key, 'dấu thừa; chạy npm run sync:accept');
  } else {
    page.locks = current;
  }
}

for (const [stack, home] of Object.entries(homes)) {
  walkStrings(home, (text, trail) => {
    if (VERSION_LITERAL.test(text)) fail(stack, trail, 'phiên bản viết cứng trên trang chủ');
  });
  for (const ref of [home.rules, home.verification]) {
    checkRef(stack, 'home', ref);
    if (!ref?.startsWith(stack + '/')) fail(stack, 'home', 'nguồn sai framework');
  }
  const links = [home.tree, home.checks, ...home.jobs.flatMap(card => card.pages)];
  for (const id of links) {
    if (!pageMap.pages[id] || (pageMap.pages[id].stack ?? 'angular') !== stack) fail(stack, 'home', 'trang không hợp lệ: ' + id);
  }
}

// ---- Sơ đồ thư mục của trang chủ (site/content/map/<stack>.json) ------------------------------------
// Mọi chữ trên sơ đồ tóm tắt một mục Markdown (ref), code lấy từ block Markdown, mỗi trang đang hiển thị
// có ít nhất một chỗ trên sơ đồ để người đọc đi từ cây thư mục tới mọi chủ đề.
const archivedPages = new Set(pageMap.groups.filter(group => group.archived).flatMap(group => group.pages));
for (const stack of Object.keys(homes)) {
  const where = `site/content/map/${stack}.json`;
  const map = maps[stack];
  if (!map) { fail(where, 'file', 'thiếu sơ đồ thư mục cho trang chủ'); continue; }
  const checkMapRef = (at, ref) => {
    if (!ref) return fail(where, at, 'thiếu `ref` tới file#heading trong Markdown (quy tắc 3)');
    if (!ref.startsWith(stack + '/')) fail(where, at, 'nguồn sai framework: ' + ref);
    const resolved = resolveAnchor(docs, ref);
    if (resolved.error) fail(where, at, `${ref}: ${resolved.error} (quy tắc 4)`);
  };
  const checkPage = (at, id) => {
    const page = pageMap.pages[id];
    if (!page || (page.stack ?? 'angular') !== stack) fail(where, at, 'trang không hợp lệ: ' + id);
    else if (archivedPages.has(id)) fail(where, at, 'trang lưu trữ không đưa vào sơ đồ: ' + id);
  };
  checkMapRef('layersRef', map.layersRef);
  const layerKeys = new Set();
  for (const layer of map.layers ?? []) {
    if (!layer.key || !layer.tag || !layer.text) fail(where, 'layers', 'mỗi tầng cần key, tag và text');
    if (layerKeys.has(layer.key)) fail(where, 'layers', 'trùng key ' + layer.key);
    layerKeys.add(layer.key);
  }
  const ids = new Set();
  let previousDepth = -1;
  for (const node of map.nodes ?? []) {
    const at = `node ${node.id ?? '?'}`;
    if (!node.id || ids.has(node.id)) fail(where, at, 'node cần id duy nhất');
    ids.add(node.id);
    for (const key of ['path', 'title', 'note', 'text']) if (!node[key]) fail(where, at, 'thiếu ' + key);
    if (!Number.isInteger(node.depth) || node.depth < 0 || node.depth > previousDepth + 1) fail(where, at, 'depth phải là số nguyên, tăng tối đa 1 so với node trước');
    previousDepth = node.depth ?? previousDepth;
    if (node.layer && !layerKeys.has(node.layer)) fail(where, at, 'layer không có trong layers: ' + node.layer);
    checkMapRef(at, node.ref);
    if (!node.code) fail(where, at, 'node cần code lấy từ Markdown (quy tắc 5)');
    else if (node.code.illustrative || node.code.role || node.code.template) fail(where, at, 'code của sơ đồ chỉ lấy từ block example hoặc block Markdown (quy tắc 5)');
    else {
      const resolved = resolveFile(docs, examples, node.code, stack);
      if (resolved.error) fail(where, at, resolved.error + ' (quy tắc 5)');
      else if (node.code.range) {
        const count = resolved.code.split('\n').length;
        const [from, to] = node.code.range;
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > count) fail(where, at, `range ${from}–${to} nằm ngoài block (${count} dòng) — code Markdown đã đổi?`);
      }
    }
    if (!node.pages?.length) fail(where, at, 'node cần ít nhất một trang chi tiết');
    for (const id of node.pages ?? []) checkPage(at, id);
  }
  if (!ids.has(map.start)) fail(where, 'start', 'node mở đầu không có trong nodes: ' + map.start);
  for (const id of map.common ?? []) checkPage('common', id);
  const placed = new Set([...(map.nodes ?? []).flatMap(node => node.pages ?? []), ...(map.common ?? [])]);
  for (const id of pageMap.groups.filter(group => !group.archived && (group.stack ?? 'angular') === stack).flatMap(group => group.pages)) {
    if (!placed.has(id)) fail(where, label(id), 'trang chưa có chỗ trên sơ đồ thư mục: thêm vào pages của một node hoặc common');
  }
  walkStrings(map, (text, trail) => {
    if (VERSION_LITERAL.test(text)) fail(where, trail, `phiên bản viết cứng “${text.match(VERSION_LITERAL)[0]}” (quy tắc 10)`);
  });
  // Quy tắc 1: Markdown đổi thì sơ đồ phải được rà lại cùng PR.
  const { locks: current, origins } = mapDependencies(docs, examples, stack, map);
  if (skipLocks) {
    // Chỉ dùng khi đang soạn.
  } else if (!accept) {
    const stored = map.locks ?? {};
    for (const [key, value] of Object.entries(current)) {
      if (!stored[key]) fail(where, origins[key], 'nguồn mới chưa được ghi dấu; rà sơ đồ rồi chạy npm run sync:accept (quy tắc 1)');
      else if (stored[key] !== value) {
        fail(where, origins[key], `${key.startsWith('section:') ? 'nội dung Markdown' : 'code mẫu'} đã đổi so với lần đồng bộ trước; cập nhật sơ đồ rồi chạy npm run sync:accept (quy tắc 1)`);
      }
    }
    for (const key of Object.keys(stored)) if (!(key in current)) fail(where, key, 'dấu thừa; chạy npm run sync:accept');
  } else {
    map.locks = current;
  }
}

if (accept) {
  const lockErrors = errors.filter(error => !/quy tắc 1\)$/u.test(error.message));
  if (lockErrors.length) {
    report(lockErrors);
    console.error('\nChưa ghi dấu: sửa các lỗi trên trước.');
    process.exit(1);
  }
  fs.writeFileSync(pageMapFile, JSON.stringify(pageMap, null, 2) + '\n');
  for (const [stack, map] of Object.entries(maps)) if (map) fs.writeFileSync(mapFile(stack), JSON.stringify(map, null, 2) + '\n');
  console.log(`Đã ghi dấu đồng bộ cho ${Object.keys(pageMap.pages).length} trang vào site/page-map.json và sơ đồ thư mục vào site/content/map/.`);
  process.exit(0);
}

function report(list) {
  const byPage = new Map();
  for (const error of list) {
    if (!byPage.has(error.id)) byPage.set(error.id, []);
    byPage.get(error.id).push(error);
  }
  for (const [id, items] of byPage) {
    console.error(`\n✗ ${label(id)}`);
    for (const item of items) console.error(`  - ${item.where}: ${item.message}`);
  }
}

if (onlyPage) errors.splice(0, errors.length, ...errors.filter(error => error.id === onlyPage));
if (errors.length) {
  report(errors);
  console.error(`\ncheck:sync FAIL — ${errors.length} lỗi. Markdown là nguồn quy tắc: sửa site theo Markdown (AGENTS.md).`);
  process.exit(1);
}
const pageCount = Object.keys(pageMap.pages).length;
const nodeCount = Object.values(maps).reduce((sum, map) => sum + (map?.nodes?.length ?? 0), 0);
console.log(`check:sync PASS — ${pageCount} trang, ${nodeCount} thư mục trên sơ đồ, ${docs.size} file Markdown, ${examples.size} block example.`);
