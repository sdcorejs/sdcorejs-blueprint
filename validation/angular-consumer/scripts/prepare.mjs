import assert from 'node:assert/strict';
import { tableSearchKey } from './core-contract.ts';
import { orderModel } from '../../order-model.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const generated = path.join(root, 'generated');
const replacements = new Set(['src/main.ts', 'src/app/app.routes.ts', 'src/modules/mdm/features/product/routes.ts']);
function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
// Delete only this script's fixed generated directory, never the authored sources.
assert.equal(path.dirname(generated), root);
fs.rmSync(generated, { recursive: true, force: true });
const examples = new Set();
for (const doc of walk(path.resolve(root, '../../angular')).filter(file => file.endsWith('.md'))) {
  for (const match of fs.readFileSync(doc, 'utf8').matchAll(/<!-- example: ([^\r\n]+) -->\s*```(?:ts|scss)\r?\n([\s\S]*?)^```/gmu)) {
    const [, name, source] = match;
    assert.ok(name.startsWith('src/') && !name.split('/').includes('..'));
    assert.ok(!examples.has(name), 'Duplicate example: ' + name);
    examples.add(name);
    const destination = path.join(generated, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, source);
  }
}
// 19 = 2 Sales + 16 nền tảng + order-line.component.ts của conventions/signals.md. Mẫu signals chỉ được trích ra,
// không nằm trong đồ thị import của main.ts nên không vào AOT/bundle; foundation vẫn type-check nó.
assert.equal(examples.size, 19, 'Review the extraction boundary when Blueprint examples change');
for (const [name, content] of orderModel) {
  assert.ok(!examples.has(name));
  examples.add(name);
  fs.mkdirSync(path.dirname(path.join(generated, name)), { recursive: true });
  fs.writeFileSync(path.join(generated, name), content);
}
for (const file of walk(path.join(root, 'src'))) {
  const name = path.relative(root, file).replaceAll('\\', '/');
  if (name.includes('/e2e/')) continue;
  assert.ok(!examples.has(name) || replacements.has(name), 'Unreviewed Blueprint override: ' + name);
  const destination = path.join(generated, name);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(file, destination);
}
// Compile the actual documentation fragments only in the browser test host.
const patterns = fs.readFileSync(path.resolve(root, '../../angular/ui-patterns.md'), 'utf8');
const fragment = (slot, label) => {
  const matches = [...patterns.matchAll(/<div (headerRight|sdFooterRight)\b[\s\S]*?<\/div>/g)]
    .filter(([html, name]) => name === slot && html.includes(label));
  assert.equal(matches.length, 1, 'Expected one action example for ' + label);
  return matches[0][0];
};
fs.writeFileSync(path.join(generated, 'src/action-examples.html'), `
  <sd-page title="Chi tiết sản phẩm">${fragment('headerRight', 'MDM_PRODUCT_C_UPDATE')}</sd-page>
  <sd-side-drawer title="Chi tiết đơn hàng">${fragment('sdFooterRight', 'CRM_ORDER_C_UPDATE')}</sd-side-drawer>
`);
// Emit one literal so the compiler checks the option, request and restored value against the same key.
const product = path.join(generated, 'src/modules/mdm/features/product/services');
fs.writeFileSync(path.join(product, 'table-search-key.ts'), `export const searchKey = '${tableSearchKey}';\n`);
// The locked build runs prepare immediately before ng. Dist may still contain a previous build.
fs.writeFileSync(path.join(generated, '.bundle-start'), '');
console.log('Node ' + process.version + ': prepared ' + examples.size + ' Markdown examples plus consumer UI/guard/resolver composition (3 explicit entry overrides).');
