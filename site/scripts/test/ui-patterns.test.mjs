import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDocs, loadSite } from '../lib/model.mjs';
import { parseMarkdown } from '../lib/markdown.mjs';
import { readPatterns } from '../lib/ui-patterns.mjs';
import { patternRoute, patternSearch } from '../../src/client/patterns/index.js';
import { selection } from '../../src/client/patterns/implementation.js';
import { fresh, productAction, results } from '../../src/client/patterns/product-list.js';

const docs = loadDocs();
const registry = loadSite().pageMap.uiPatterns;
const { catalog } = readPatterns(docs, registry);
const list = 'product-list';

test('Mỗi kết quả tìm kiếm có URL hợp lệ, React và Next.js chia sẻ hai block theo thiết bị', () => {
  const pattern = catalog.patterns[list];
  const links = patternSearch(catalog).map((hit) => patternRoute('#/' + hit.id, catalog));
  assert.ok(links.every(Boolean));
  for (const route of links.filter((link) => link.choice)) {
    const { lib, snippet } = selection(catalog, catalog.patterns[route.id], route.choice);
    assert.ok(snippet.code);
    assert.equal(snippet, catalog.patterns[route.id].samples[lib.id][route.choice.device]);
  }
  for (const device of ['mobile', 'desktop']) {
    const choose = (framework) => selection(catalog, pattern, { framework, system: 'material', device });
    assert.equal(choose('react').snippet, choose('nextjs').snippet);
    assert.notEqual(choose('react').framework.roles.link, choose('nextjs').framework.roles.link);
  }
  assert.equal(patternRoute('#/ui-patterns/product-list/implementation/invalid/material/mobile', catalog), null);
  assert.equal(patternRoute('#/ui-patterns/product-list/rules/missing', catalog), null);
});

test('Thêm host dùng React và DS mới chỉ bằng Markdown và khai báo, không sửa quy tắc', () => {
  const config = structuredClone(registry);
  const extra = new Map(docs);
  const add = (path, slug, text) => {
    const file = 'ui-patterns/' + path + '.md';
    extra.set(file, parseMarkdown(text, file));
    return file + '#' + slug;
  };
  config.frameworks.portal = {
    runtime: 'react',
    source: add(
      'frameworks/portal',
      'portal',
      [
        '# Portal',
        '',
        'Ví dụ kiểm tra.',
        '',
        '| Vai trò | Component |',
        '| --- | --- |',
        '| link | PortalLink |',
      ].join('\n'),
    ),
  };
  const kit = docs
    .get('ui-patterns/design-systems/shadcn-ui.md')
    .text.replace('# shadcn/ui', '# Test')
    .replace('## shadcn/ui React', '## Demo')
    .replace('| card | Card |', '| card | DemoCard |');
  config.systems.test = { source: add('design-systems/test', 'test', kit), libraries: { react: 'demo' } };
  const testSite = () => readPatterns(extra, config).catalog;
  const choose = (data) =>
    selection(data, data.patterns[list], { framework: 'portal', system: 'test', device: 'mobile' });
  assert.equal(choose(testSite()).sample, undefined);
  const sample = [
    '# Demo',
    '',
    ...['Desktop', 'Mobile'].flatMap((name) => [
      '## ' + name,
      '',
      '<!-- example: demo/' + name + '.tsx -->',
      '~~~tsx',
      'export const ' + name + ' = 1',
      '~~~',
      '',
    ]),
  ].join('\n');
  config.patterns[list].examples.demo = add('examples/product-list/demo', 'demo', sample);
  const extended = testSite();
  assert.deepEqual(extended.patterns[list].rows, catalog.patterns[list].rows);
  assert.equal(choose(extended).framework.roles.link, 'PortalLink');
  assert.equal(choose(extended).lib.roles.card, 'DemoCard');
  assert.equal(choose(extended).snippet.code, 'export const Mobile = 1');
  assert.ok(patternSearch(extended).some((hit) => hit.id.endsWith('/portal/test/mobile')));
});

test('Pattern đủ cách chọn giao diện, tham số và yêu cầu vai trò, thiếu mục nào đều báo lỗi', () => {
  const pattern = catalog.patterns[list];
  assert.deepEqual(
    pattern.rows.map((row) => row.id),
    ['record', 'open', 'filter', 'summary', 'sort', 'create', 'action', 'page'],
  );
  assert.ok(pattern.layouts.length && pattern.params.length);
  assert.ok(pattern.needs.some((need) => need.role === 'sheet'));
  const file = 'ui-patterns/patterns/product-list.md';
  const broken = (from, to) => {
    const text = docs.get(file).text;
    assert.ok(text.includes(from));
    const copy = new Map(docs).set(file, parseMarkdown(text.replace(from, to), file));
    return () => readPatterns(copy, registry);
  };
  assert.throws(broken('## Chọn giao diện', '## Khác'), /cách chọn giao diện/u);
  assert.throws(broken('## Tham số của màn', '## Khác'));
  assert.throws(broken('| sheet | MUST', '| drawer | MUST'), /vai trò chưa dùng drawer/u);
});

test('Đổi tiêu chí thật mới về trang đầu, sắp xếp có khóa phụ và xóa lọc giữ thứ tự', () => {
  const state = fresh();
  productAction(state, 'sortby', 'status-asc');
  const order = results(state);
  for (const [i, item] of order.slice(1).entries())
    if (order[i].status === item.status) assert.ok(order[i].id < item.id);
  productAction(state, 'next');
  productAction(state, 'filters');
  productAction(state, 'apply');
  assert.equal(state.page, 1);
  state.temp.status = 'inactive';
  productAction(state, 'apply');
  assert.equal(state.page, 0);
  productAction(state, 'clear');
  assert.deepEqual([state.status, state.sort, state.desc], ['all', 'status', false]);
});
