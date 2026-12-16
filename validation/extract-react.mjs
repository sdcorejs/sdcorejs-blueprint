// The three consumers compile the same marked samples. No overrides or fallback files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const validation = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(validation, '../react');
const mode = process.argv[2];
const targets = { foundation: 'react-foundation', next: 'nextjs-consumer', spa: 'react-spa' };
assert.ok(Object.hasOwn(targets, mode));
const project = path.join(validation, targets[mode]);
const out = path.join(project, 'generated');
const files = new Map();
for (const name of fs.readdirSync(docs, { recursive: true }).sort()) {
  if (!name.endsWith('.md')) continue;
  const file = path.join(docs, name);
  const text = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  assert.equal((text.match(/^```/gm) ?? []).length % 2, 0, 'Unbalanced fences in ' + file);
  for (const [, href] of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    if (!/^(?:https?:|#)/.test(href)) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), href.split('#')[0])), file + ' → ' + href);
    }
  }
  const blocks = [...text.matchAll(/^<!-- example: (.+?) -->\n```(tsx?)\n([\s\S]*?)^```$/gm)];
  assert.equal(blocks.length, (text.match(/<!-- example:/g) ?? []).length, 'Invalid marker in ' + file);
  for (const [, target, lang, source] of blocks) {
    assert.match(target, /^src\/(?:[\w\[\]-]+\/)*[\w.-]+\.tsx?$/);
    assert.ok(target.endsWith('.' + lang), target);
    assert.ok(!files.has(target), 'Duplicate example ' + target);
    const folder = name.split(path.sep)[0];
    const owner = folder === 'nextjs' ? 'next' : folder === 'spa' ? 'spa' : 'foundation';
    if (owner !== 'next') {
      assert.match(target, owner === 'spa' ? /^src\/spa\// : /^src\/modules\//);
      assert.doesNotMatch(source, /['"](?:next(?:\/[^'"]*)?|server-only)['"]/);
    }
    if (owner !== 'spa') assert.doesNotMatch(source, /['"]react-router(?:\/[^'"]*)?['"]/);
    files.set(target, { source, owner });
  }
}
assert.ok(files.has('src/modules/mdm/features/product/index.ts'));
assert.ok(files.has('src/app/mdm/product/[id]/page.tsx'));
assert.ok(files.has('src/spa/main.tsx'));
fs.rmSync(out, { force: true, recursive: true });
if (mode === 'foundation') fs.rmSync(path.join(project, 'dist'), { force: true, recursive: true });
let count = 0;
for (const [target, { owner, source }] of files) {
  if (owner !== 'foundation' && owner !== mode) continue;
  const dest = path.join(out, target);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, source);
  count++;
}
if (mode === 'next') fs.copyFileSync(path.join(project, 'tsconfig.json'), path.join(out, 'tsconfig.json'));
console.log(mode + ': ' + count + ' TS/TSX samples from react/');
