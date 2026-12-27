import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist/consumer');
const marker = path.join(root, 'generated/.bundle-start');
const names = ['stats.json', 'browser-stats.json'].filter(name => fs.existsSync(path.join(dist, name)));
assert.ok(names.length, 'Missing stats in dist/consumer (stats.json or browser-stats.json)');
assert.equal(names.length, 1, 'Ambiguous stats in dist/consumer: ' + names.join(', '));
assert.ok(fs.existsSync(marker), 'Missing build marker. Run npm run build');
const started = fs.statSync(marker, { bigint: true }).mtimeNs;
const file = path.join(dist, names[0]);
const source = fs.lstatSync(file, { bigint: true });
assert.ok(source.isFile() && source.mtimeNs >= started, 'Stale stats or invalid source: ' + names[0]);
let stats;
try {
  stats = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (cause) {
  throw new Error('Invalid stats JSON: ' + names[0], { cause });
}
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
assert.ok(record(stats) && record(stats.inputs) && Object.keys(stats.inputs).length && record(stats.outputs),
  'Invalid stats: expected input and output maps');
const { outputs } = stats;
for (const [name, input] of Object.entries(stats.inputs)) {
  assert.ok(record(input) && Array.isArray(input.imports) && Number.isSafeInteger(input.bytes) && input.bytes >= 0,
    'Invalid stats input: ' + name);
}
for (const [name, output] of Object.entries(outputs)) {
  assert.ok(record(output) && record(output.inputs) && Array.isArray(output.imports) &&
    Object.keys(output.inputs).every(input => Object.hasOwn(stats.inputs, input)) &&
    output.imports.every(item => record(item) && typeof item.kind === 'string' && typeof item.path === 'string') &&
    Number.isSafeInteger(output.bytes) && output.bytes >= 0, 'Invalid stats output: ' + name);
}
const mains = Object.keys(outputs).filter(name => /^main-[^/\\]+\.js$/.test(name));
assert.equal(mains.length, 1, 'Missing or ambiguous production main bundle');
const [main] = mains;
const bundle = fs.statSync(path.join(dist, 'browser', main), { bigint: true });
assert.ok(bundle.mtimeNs >= started && bundle.size === BigInt(outputs[main].bytes) &&
  fs.readFileSync(path.join(dist, 'browser/index.html'), 'utf8').includes('src="' + main + '"'),
  'Bundle mismatch: ' + main);
console.log('Checked dist/consumer/' + names[0] + ' against browser/' + main);
const visited = new Set();
function visit(name) {
  if (visited.has(name)) return;
  visited.add(name);
  const output = outputs[name];
  assert.ok(output, 'Unknown bundle: ' + name);
  for (const input of Object.keys(output.inputs)) {
    assert.ok(!input.includes('generated/src/modules/'), 'Module eagerly bundled: ' + input);
  }
  for (const item of output.imports) {
    if (item.kind === 'dynamic-import' || item.external) continue;
    visit(outputs[item.path] ? item.path : path.posix.join(path.posix.dirname(name), item.path));
  }
}
visit(main);
for (const input of Object.keys(stats.inputs)) {
  assert.ok(!/(?:\/testing\/|\/e2e\/|\.spec\.ts$|@angular\/compiler\/)/.test(input), 'Test/JIT dependency in production: ' + input);
}
for (const page of ['list', 'detail', 'create', 'update']) {
  assert.ok(Object.entries(outputs).some(([name, output]) => !visited.has(name) &&
    output.entryPoint?.endsWith('/' + page + '.component.ts')), 'Page missing a lazy entry: ' + page);
}
fs.unlinkSync(marker);
console.log('PASS: module excluded from initial static graph; four lazy pages; no test support or Angular JIT compiler in AOT bundle.');
