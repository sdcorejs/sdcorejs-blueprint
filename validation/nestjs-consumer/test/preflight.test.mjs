import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspect } from '../preflight.mjs';

const kit = fileURLToPath(new URL('../', import.meta.url));

test('installed consumer has one compatible dependency tree', () => {
  const result = inspect(kit);
  assert.deepEqual(result.problems, []);
  assert.equal(result.packages['@sdcorejs/nestjs'], result.target);
});

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nest-check-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file, text) => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  write('api/package.json', '{"scripts":{"build":"exit 1","test":"exit 1"}}');
  return { root, write, api: path.join(root, 'api') };
}

test('contract mirrors are discovered statically and no consumer code executes', t => {
  const { write, api } = fixture(t);
  write('api/scripts/generate.ts', [
    "throw Error('never execute a project script');",
    "for (const repo of ['ui-a', 'ui-b']) { const path = '../' + repo + '/src/gen/list.ts'; }",
    "for (const app of ['ui-a']) { const path = `../${app}/src/types.ts`; }",
    "const ignore = '../' + resolveProject() + '/src/unknown.ts';",
  ].join('\n'));
  write('ui-a/src/gen/list.ts', 'export {};');
  write('ui-a/src/types.ts', 'export {};');
  write('api/src/repo.ts', 'class Repo { updateRow(id: string) {} }');
  write('api/src/service.ts', 'class Service { run() { this.repo.updateRow(1); } }');
  write('api/scripts/schema.ts', 'const node = property.valueDeclaration;');
  const report = inspect(api, ['../extra.ts']);
  assert.deepEqual(report.clients, ['../extra.ts', '../ui-a/src/gen/list.ts', '../ui-a/src/types.ts', '../ui-b/src/gen/list.ts']);
  assert.deepEqual(report.problems.filter(p => p.startsWith('MISSING_CLIENT')), ['MISSING_CLIENT ../extra.ts', 'MISSING_CLIENT ../ui-b/src/gen/list.ts']);
  assert(report.problems.includes('CORE_VERSION'));
  assert(report.problems.includes('NPM_LOCK_REQUIRED'));
  assert.deepEqual(report.review.filter(p => p.startsWith('CHECK_REPOSITORY ')), ['CHECK_REPOSITORY ' + path.join('src', 'repo.ts')]);
  assert(report.review.some(p => p.startsWith('CHECK_DTO_GENERATOR ')));
  assert.deepEqual(report.scripts, ['build', 'test']);
  const cli = path.join(kit, 'preflight.mjs');
  assert.equal(spawnSync(process.execPath, [cli, api]).status, 1);
  assert.equal(spawnSync(process.execPath, [cli]).status, 2);
});

test('duplicate ORM instances are rejected even with identical version numbers', t => {
  const { write, api } = fixture(t);
  const name = '@sdcorejs/nestjs';
  const lock = JSON.parse(fs.readFileSync(path.join(kit, 'package-lock.json'), 'utf8'));
  const current = lock.packages['node_modules/' + name];
  write('api/package.json', JSON.stringify(lock.packages['']));
  const install = (where, pkg, version) => {
    write(where + '/node_modules/' + pkg + '/package.json', JSON.stringify({ name: pkg, version, main: 'index.js' }));
    write(where + '/node_modules/' + pkg + '/index.js', "throw Error('do not import');");
  };
  for (const pkg of [name, ...Object.keys(current.peerDependencies)]) {
    install('api', pkg, lock.packages['node_modules/' + pkg].version);
  }
  const orm = lock.packages['node_modules/typeorm'];
  write('api/package-lock.json', JSON.stringify(lock));
  assert.deepEqual(inspect(api).problems, []);
  install('api/node_modules/' + name, 'typeorm', orm.version);
  lock.packages['node_modules/' + name + '/node_modules/typeorm'] = { ...orm };
  orm.resolved = 'https://example.invalid/other.tgz';
  write('api/package-lock.json', JSON.stringify(lock));
  // A new CLI invocation sees the new tree independently of Node's resolution cache.
  const run = spawnSync(process.execPath, [path.join(kit, 'preflight.mjs'), api], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.deepEqual(JSON.parse(run.stdout).problems, ['DI_IDENTITY typeorm', 'MULTIPLE_LOCK_ENTRIES typeorm', 'PEER_VERSION typeorm']);
});
