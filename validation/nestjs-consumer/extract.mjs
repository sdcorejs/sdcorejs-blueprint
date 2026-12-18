import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const docs = path.resolve(root, '../../nestjs');
const files = new Map();
for (const name of fs.readdirSync(docs, { recursive: true }).filter(name => name.endsWith('.md'))) {
  const source = path.join(docs, name);
  const markdown = fs.readFileSync(source, 'utf8').replaceAll('\r\n', '\n');
  assert.equal((markdown.match(/^```/gm) ?? []).length % 2, 0, 'Unbalanced fences in ' + name);
  for (const [, href] of markdown.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    if (!/^(?:https?:|#)/.test(href)) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(source), href.split('#')[0])), name + ' → ' + href);
    }
  }
  const matches = [...markdown.matchAll(/^<!-- example: (.+?) -->\n```(ts|js|dockerfile)\n([\s\S]*?)^```$/gm)];
  assert.equal(matches.length, markdown.split('<!-- example:').length - 1, name);
  for (const [, file, language, code] of matches) {
    if (language === 'js') assert.equal(file, 'eslint.config.mjs');
    else if (language === 'dockerfile') assert.equal(file, 'Dockerfile');
    else assert.match(file, /^src\/(?:[a-z0-9-]+\/)*[a-z0-9.-]+\.ts$/);
    assert(!files.has(file), 'duplicate ' + file);
    files.set(file, code);
  }
}
assert(files.has('eslint.config.mjs'));
assert(files.has('Dockerfile'));
for (const entry of ['main.ts', 'app.module.ts', 'app.config.ts']) assert(files.has('src/' + entry), entry);
for (const folder of ['generated', 'dist']) fs.rmSync(path.join(root, folder), { recursive: true, force: true });
for (const [file, code] of files) {
  const output = path.join(root, 'generated', file);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, code);
}
console.log('NestJS · ' + (files.size - 2) + ' TypeScript files, ESLint and Dockerfile from Markdown');
