// Chạy check:sync trên bản sao repo, sửa thử Markdown và kiểm thông báo chỉ đúng file và trang.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const repoDir = path.resolve(siteDir, '..');
const script = path.join(siteDir, 'scripts', 'check-sync.mjs');

function copyRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-sync-'));
  fs.cpSync(path.join(repoDir, 'nestjs'), path.join(root, 'nestjs'), { recursive: true });
  fs.cpSync(path.join(repoDir, 'angular'), path.join(root, 'angular'), { recursive: true });
  fs.cpSync(path.join(repoDir, 'react'), path.join(root, 'react'), { recursive: true });
  fs.cpSync(path.join(repoDir, 'ui-patterns'), path.join(root, 'ui-patterns'), { recursive: true });
  for (const name of ['angular-foundation', 'angular-consumer', 'react-foundation', 'nextjs-consumer', 'react-spa', 'nestjs-consumer']) {
    fs.mkdirSync(path.join(root, 'validation', name), { recursive: true });
    fs.copyFileSync(path.join(repoDir, 'validation', name, 'package.json'), path.join(root, 'validation', name, 'package.json'));
  }
  for (const name of ['page-map.json', 'content', 'assets']) {
    fs.cpSync(path.join(siteDir, name), path.join(root, 'site', name), { recursive: true });
  }
  return root;
}

function run(root) {
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, BP_REPO_DIR: root, BP_SITE_DIR: path.join(root, 'site') },
  });
  return { status: result.status, output: result.stdout + result.stderr };
}

function edit(root, file, from, to) {
  const target = path.join(root, file);
  const text = fs.readFileSync(target, 'utf8');
  assert.ok(text.includes(from), `fixture: ${file} không còn chứa “${from}”`);
  fs.writeFileSync(target, text.replace(from, to));
}

test('repo hiện tại PASS', () => {
  const root = copyRepo();
  const { status, output } = run(root);
  assert.equal(status, 0, output);
  assert.match(output, /check:sync PASS/u);
});

test('đổi tên heading → FAIL, chỉ đúng anchor và trang', () => {
  const root = copyRepo();
  edit(root, 'angular/project-structure/routes.md', '## Contract vào route có ID', '## Contract route có ID');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /BP-05 bp-routes/u);
  assert.match(output, /angular\/project-structure\/routes\.md#contract-vào-route-có-id/u);
  assert.match(output, /không có heading/u);
});

test('sửa một dòng trong block example → FAIL, chỉ file Markdown, dòng và trang', () => {
  const root = copyRepo();
  edit(root, 'angular/project-structure/routes.md', "title: 'Tạo sản phẩm',", "title: 'Tạo mới sản phẩm',");
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /BP-05 bp-routes/u);
  assert.match(output, /angular\/project-structure\/routes\.md:\d+ \(src\/modules\/mdm\/features\/product\/routes\.ts\): code mẫu đã đổi/u);
});

test('sửa quy tắc trong mục nguồn → FAIL cho trang dùng mục đó', () => {
  const root = copyRepo();
  edit(root, 'angular/project-structure/routes.md', 'Không hardcode các URL lỗi', 'Tránh hardcode các URL lỗi');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /routes\.md#lỗi-trước-activation: nội dung Markdown đã đổi/u);
});

test('file Markdown mới chưa map → FAIL', () => {
  const root = copyRepo();
  fs.writeFileSync(path.join(root, 'angular/conventions/new-topic.md'), '# Chủ đề mới\n');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /angular\/conventions\/new-topic\.md: file Markdown chưa có trang/u);
});

test('rule ESLint không có trong eslint.md → FAIL', () => {
  const root = copyRepo();
  edit(root, 'site/content/pages/bp-routes.json', '"rule": "no-restricted-imports"', '"rule": "no-made-up-rule"');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /lint no-made-up-rule: rule không có trong angular\/conventions\/eslint\.md/u);
});

test('callout Tránh không có câu cấm trong Markdown → FAIL', () => {
  const root = copyRepo();
  edit(root, 'site/content/pages/bp-routes.json', '"quote": "Không hardcode các URL lỗi của một Application vào module tái sử dụng."', '"quote": "Câu không có trong Markdown."');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /quote không có trong angular\/project-structure\/routes\.md#lỗi-trước-activation/u);
});

test('phiên bản viết cứng trong nội dung → FAIL', () => {
  const root = copyRepo();
  edit(root, 'site/content/pages/bp-routes.json', 'Với Core {core},', 'Với Core 22.3.1,');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /phiên bản viết cứng/u);
});

test('React and Angular can use the same model path independently', () => {
  const root = copyRepo();
  edit(root, 'react/project-structure/services.md', 'pageSize: 2,', 'pageSize: 10,');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /react-services/u);
  assert.match(output, /product\.model\.ts\): code mẫu đã đổi/u);
  assert.doesNotMatch(output, /bp-services/u);
});

test('TSX change in App Router must be reviewed on its site page', () => {
  const root = copyRepo();
  edit(root, 'react/nextjs/rendering.md', 'Danh sách sản phẩm', 'Tất cả sản phẩm');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /next-rendering/u);
  assert.match(output, /page\.tsx\): code mẫu đã đổi/u);
});

test('React docs and Next.js versions are covered by sync checks', () => {
  const root = copyRepo();
  fs.writeFileSync(path.join(root, 'react/nextjs/new.md'), '# Chưa đồng bộ\n');
  edit(root, 'site/content/react-home.json', 'Next.js App Router', 'Next.js 16.0.0');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /react\/nextjs\/new\.md: file Markdown chưa có trang/u);
  assert.match(output, /phiên bản viết cứng/u);
});

test('NestJS controller, track and template are locked to their Markdown source', () => {
  const root = copyRepo();
  edit(root, 'nestjs/http.md', "@Controller('sales')", "@Controller('orders')");
  edit(root, 'nestjs/AGENTS.template.md', 'Hướng dẫn làm việc', 'Hướng dẫn mới');
  edit(root, 'site/content/nestjs-home.json', 'API với NestJS', 'API với NestJS 11.0');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /N-04 nest-http \(#\/nest-http\)\n  - nestjs\/http\.md:\d+ \(src\/modules\/sales\/features\/order\/order\.controller\.ts\): code mẫu đã đổi/u);
  assert.match(output, /N-12 nest-ai \(#\/nest-ai\)\n  - nestjs\/AGENTS\.template\.md:/u);
  assert.match(output, /phiên bản viết cứng/u);
});

test('an AI template cannot reference a different stack', () => {
  const root = copyRepo();
  edit(root, 'site/page-map.json', '"template": "react/nextjs/AGENTS.template.md"', '"template": "angular/AGENTS.template.md"');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /R-18 next-ai \(#\/next-ai\)\n  - files\.agents: Mẫu AGENTS\.md sai track/u);
});

test('Product, worker and ESLint are tracked from runnable Markdown', () => {
  const root = copyRepo();
  edit(root, 'nestjs/product.md', 'this.stock.hasAvailable', 'this.stock.ignoreAvailable');
  edit(root, 'nestjs/operations.md', 'await client.send(event)', 'await client.notify(event)');
  edit(root, 'nestjs/conventions/eslint.md', 'blueprint/module-boundaries', 'blueprint/new-rule');
  edit(root, 'site/content/pages/nest-lint.json', 'blueprint/module-boundaries', 'blueprint/missing-rule');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /product\.service\.ts\): code mẫu đã đổi/u);
  assert.match(output, /outbox\.worker\.ts\): code mẫu đã đổi/u);
  assert.match(output, /blueprint\/missing-rule: rule không có/u);
});

test('the NestJS explorer includes every runnable file outside hidden documents', async () => {
  const { exampleIndex, exampleKey, loadDocs, loadSite } = await import('../lib/model.mjs');
  const { pageMap } = loadSite();
  const hidden = new Set((pageMap.hidden ?? []).map(item => item.file));
  const shown = new Set(Object.values(pageMap.pages)
    .filter(page => page.stack === 'nestjs')
    .flatMap(page => Object.values(page.files ?? {}).filter(file => file.example)
      .map(file => exampleKey('nestjs', file.example))));
  const expected = [...exampleIndex(loadDocs())]
    .filter(([, [source]]) => source.doc.file.startsWith('nestjs/') && !hidden.has(source.doc.file))
    .map(([key]) => key);
  assert.ok(expected.length > 0);
  for (const key of expected) assert.ok(shown.has(key), 'Missing NestJS example ' + key);
});

// ---- Sơ đồ thư mục (site/content/map/<stack>.json) -----------------------------------------------
function editJson(root, file, change) {
  const target = path.join(root, file);
  const value = JSON.parse(fs.readFileSync(target, 'utf8'));
  change(value);
  fs.writeFileSync(target, JSON.stringify(value, null, 2) + '\n');
}

test('sơ đồ thư mục: trang hiển thị chưa có chỗ trên sơ đồ → FAIL', () => {
  const root = copyRepo();
  editJson(root, 'site/content/map/angular.json', map => { map.common = map.common.filter(id => id !== 'bp-a11y'); });
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /✗ site\/content\/map\/angular\.json/u);
  assert.match(output, /BP-19 bp-a11y \(#\/bp-a11y\): trang chưa có chỗ trên sơ đồ thư mục/u);
});

test('sơ đồ thư mục: trang lưu trữ, trang khác framework và node mở đầu sai → FAIL', () => {
  const root = copyRepo();
  editJson(root, 'site/content/map/react.json', map => { map.common.push('react-spa', 'bp-tree'); map.start = 'khong-co'; });
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /trang lưu trữ không đưa vào sơ đồ: react-spa/u);
  assert.match(output, /trang không hợp lệ: bp-tree/u);
  assert.match(output, /node mở đầu không có trong nodes: khong-co/u);
});

test('sơ đồ thư mục: chữ phải có nguồn đúng framework, code chỉ lấy từ Markdown, range nằm trong block → FAIL', () => {
  const root = copyRepo();
  editJson(root, 'site/content/map/nestjs.json', map => {
    map.nodes[0].ref = 'angular/project-structure/README.md#quyền-sở-hữu';
    map.nodes[1].code = { illustrative: 'illustrative/khong-co.ts' };
    map.nodes.find(node => node.code?.range).code.range = [1, 999];
    map.nodes[2].text = 'Dùng NestJS 11.0 cho host';
  });
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /node host: nguồn sai framework: angular\//u);
  assert.match(output, /code của sơ đồ chỉ lấy từ block example hoặc block Markdown/u);
  assert.match(output, /range 1–999 nằm ngoài block/u);
  assert.match(output, /phiên bản viết cứng “NestJS 11\.0”/u);
});

test('sơ đồ thư mục: đổi cây thư mục hoặc mục nguồn trong Markdown → FAIL cho sơ đồ', () => {
  const root = copyRepo();
  edit(root, 'angular/project-structure/README.md', '# Tên module ví dụ', '# Tên module mẫu');
  edit(root, 'nestjs/identity.md', 'Không lấy vai trò hay tenant từ body hoặc header tự khai.', 'Không đọc vai trò hay tenant từ body hoặc header tự khai.');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /✗ site\/content\/map\/angular\.json\n {2}- angular\/project-structure\/README\.md:\d+ \(angular\/project-structure\/README\.md#cấu-trúc-tổng-thể\[0\]\): code mẫu đã đổi/u);
  assert.match(output, /✗ site\/content\/map\/nestjs\.json[\s\S]*nestjs\/identity\.md#nguồn-danh-tính: nội dung Markdown đã đổi/u);
});

test('UI Patterns chặn mã UX trùng và vai trò không có nguồn, kể cả khi chấp nhận dấu mới', () => {
  const root = copyRepo();
  const file = 'ui-patterns/patterns/product-list.md';
  edit(root, file, '| open | Mở chi tiết', '| record | Mở chi tiết');
  const result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.output, /trùng record/u);
  edit(root, file, '| record | Mở chi tiết', '| open | Mở chi tiết');
  edit(root, file, '| record | table | card |', '| record | table | missing-card |');
  const failed = spawnSync(process.execPath, [script, '--accept'], {
    encoding: 'utf8',
    env: { ...process.env, BP_REPO_DIR: root, BP_SITE_DIR: path.join(root, 'site') },
  });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /vai trò missing-card/u);
});

test('UI Patterns phát hiện sửa code minh họa khi chưa rà bảng ánh xạ', () => {
  const root = copyRepo();
  const file = 'ui-patterns/examples/product-list/ng-zorro.md';
  edit(root, file, '<nz-card>', '<nz-card class="test">');
  const { status, output } = run(root);
  assert.equal(status, 1);
  assert.match(output, /ng-zorro\.md: nguồn UI Patterns đã đổi/u);
});
