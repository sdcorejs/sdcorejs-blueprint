import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

// Load the real module next to a fake Core manifest, so this runs before npm ci.
async function contract(t, version) {
  const root = mkdtempSync(join(tmpdir(), 'blueprint-core-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const core = join(root, 'node_modules/@sdcorejs/angular');
  mkdirSync(core, { recursive: true });
  writeFileSync(join(core, 'package.json'), JSON.stringify({ version }));
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
  copyFileSync(join(import.meta.dirname, 'core-contract.ts'), join(root, 'core-contract.ts'));
  const { tableSearchKey, inPageConfirmation } = await import(pathToFileURL(join(root, 'core-contract.ts')).href);
  return { tableSearchKey, inPageConfirmation };
}

for (const version of ['22.3.1', '22.3.9', '22.3.14']) {
  test('Core ' + version + ' uses quickSearch and window.confirm', async t => {
    assert.deepEqual(await contract(t, version), { tableSearchKey: 'quickSearch', inPageConfirmation: false });
  });
}

// 22.3.15 is the release that ships the change. 22.3.16 is only the number of the dry-run package.
for (const version of ['22.3.15', '22.3.16', '22.3.100', '22.4.0', '22.10.0', '23.0.0']) {
  test('Core ' + version + ' uses search and the in-page dialog', async t => {
    assert.deepEqual(await contract(t, version), { tableSearchKey: 'search', inPageConfirmation: true });
  });
}
