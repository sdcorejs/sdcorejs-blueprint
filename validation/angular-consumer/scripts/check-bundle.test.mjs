import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'blueprint-stats-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist/consumer');
  for (const dir of ['generated', 'scripts', 'dist/consumer/browser']) mkdirSync(join(root, dir), { recursive: true });
  copyFileSync(new URL('./check-bundle.mjs', import.meta.url), join(root, 'scripts/check-bundle.mjs'));
  writeFileSync(join(root, 'generated/.bundle-start'), '');
  const main = 'main-ABC.js';
  writeFileSync(join(dist, 'browser/index.html'), '<script src="' + main + '"></script>');
  const inputs = {};
  const outputs = {};
  for (const name of ['main', 'list', 'detail', 'create', 'update']) {
    const file = name === 'main' ? main : name + '.js';
    const source = name === 'main' ? 'generated/src/main.ts' : 'generated/src/modules/mdm/features/product/pages/' + name + '/' + name + '.component.ts';
    inputs[source] = { imports: [], bytes: 1 };
    outputs[file] = { entryPoint: source, imports: [], inputs: { [source]: { bytesInOutput: 1 } }, bytes: 1 };
    writeFileSync(join(dist, 'browser', file), 'x');
    if (file !== main) outputs[main].imports.push({ kind: 'dynamic-import', path: file });
  }
  return {
    inputs, outputs, main,
    write(name = 'stats.json', data = JSON.stringify({ inputs, outputs })) {
      const file = join(dist, name);
      writeFileSync(file, data);
      return file;
    },
    verify(error) {
      const result = spawnSync(process.execPath, ['scripts/check-bundle.mjs'], { cwd: root, encoding: 'utf8' });
      assert.equal(result.status, error ? 1 : 0, result.stderr);
      if (error) assert.match(result.stderr, error);
      else assert.match(result.stdout, /PASS/);
    },
  };
}

for (const name of ['stats.json', 'browser-stats.json']) {
  test('current ' + name, t => {
    const f = fixture(t);
    f.write(name);
    f.verify();
  });
  test('stale ' + name, t => {
    const f = fixture(t);
    utimesSync(f.write(name), 1, 1);
    f.verify(/Stale stats/);
  });
}
test('missing stats', t => fixture(t).verify(/Missing stats/));
test('two possible sources', t => {
  const f = fixture(t);
  f.write();
  f.write('browser-stats.json');
  f.verify(/Ambiguous stats/);
});
test('invalid JSON', t => {
  const f = fixture(t);
  f.write('stats.json', '{');
  f.verify(/Invalid stats JSON/);
});
test('missing public graph', t => {
  const f = fixture(t);
  f.write('stats.json', '{"inputs":[],"outputs":{}}');
  f.verify(/Invalid stats/);
});
for (const [name, breakGraph, error] of [
  ['malformed input', f => f.inputs.bad = null, /Invalid stats input/],
  ['missing imports', f => delete f.outputs[f.main].imports, /Invalid stats/],
  ['origin mismatch', f => f.outputs[f.main].bytes++, /Bundle mismatch/],
  ['missing page', f => delete f.outputs['list.js'], /Page missing|Unknown bundle/],
  ['broken static edge', f => f.outputs[f.main].imports.push({ path: 'lost.js', kind: 'import-statement' }), /Unknown bundle/],
  ['eager module', f => f.outputs[f.main].imports[0].kind = 'import-statement', /Module eagerly bundled/],
  ['test', f => f.inputs['src/bad.spec.ts'] = { imports: [], bytes: 1 }, /Test\/JIT/],
  ['JIT', f => f.inputs['node_modules/@angular/compiler/index.js'] = { imports: [], bytes: 1 }, /Test\/JIT/],
]) {
  test(name, t => {
    const f = fixture(t);
    breakGraph(f);
    f.write();
    f.verify(error);
  });
}
