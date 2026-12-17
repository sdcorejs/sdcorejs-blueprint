// Only the framework-free business contracts are shared with Angular.
import fs from 'node:fs';
import assert from 'node:assert/strict';

const file = new URL('../react/project-structure/order-editor.md', import.meta.url);
const source = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const modules = new Set(['src/modules/mdm/lookups/index.ts', 'src/modules/inventory/index.ts', 'src/modules/sales/order.ts']);
export const orderModel = new Map();
for (const [, path, code] of source.matchAll(/^<!-- example: (.+?) -->\n```ts\n([\s\S]*?)^```$/gm)) {
  if (!modules.has(path)) continue;
  assert.doesNotMatch(code, /from ['"](?!\.{1,2}\/)/);
  assert.ok(!orderModel.has(path));
  orderModel.set(path, code);
}
assert.deepEqual(new Set(orderModel.keys()), modules);
