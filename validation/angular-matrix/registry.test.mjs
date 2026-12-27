import { test } from 'node:test';
import assert from 'node:assert/strict';
import { select } from './registry.mjs';

// Historical control pairs from Blueprint #24. They do not constrain the live registry.
const pairs = [
  ['22.1.6', '22.1.7', '22.1.6', '22.3.1', '1.2.5'],
  ['22.3.4', '22.3.2', '22.3.5', '22.3.14', '1.3.2'],
];
function fixture([angular, cli, material, core, utils]) {
  const versions = {};
  const add = (name, version, peerDependencies = {}) => {
    (versions[name] ??= {})[version] = { name, version, peerDependencies, engines: { node: '>=24' } };
  };
  for (const name of ['animations', 'core', 'common', 'forms', 'router', 'platform-browser', 'compiler', 'compiler-cli']) {
    add('@angular/' + name, angular, name === 'compiler-cli' ? { typescript: '>=6.0 <6.1' } : {});
  }
  for (const name of ['cli', 'build']) add('@angular/' + name, cli);
  add('@angular/cdk', material);
  add('@angular/material', material, { '@angular/cdk': material });
  add('@angular/material-date-fns-adapter', material, { '@angular/material': material, 'date-fns': '<5' });
  add('@sdcorejs/angular', core, { '@angular/core': '^22', '@angular/material-date-fns-adapter': '^22' });
  add('@sdcorejs/utils', utils);
  add('typescript', '6.0.3');
  add('typescript', '7.1.2');
  add('rxjs', '7.8.2');
  add('tslib', '2.8.1');
  add('date-fns', '4.4.0');
  return versions;
}
const runtime = { node: '24.19.0', npm: '11.20.0' };
for (const pair of pairs) {
  test('published fixture Angular ' + pair[0] + ' / Core ' + pair[3], () => {
    const registry = fixture(pair);
    const { selected, rejected } = select(registry, runtime);
    assert.equal(selected['@sdcorejs/angular'], pair[3]);
    assert.equal(selected['@angular/core'], pair[0]);
    assert.equal(selected['@angular/material-date-fns-adapter'], pair[2]);
    assert.equal(selected['@angular/build'], pair[1]);
    assert.equal(selected.typescript, '6.0.3');
    assert.match(JSON.stringify(rejected), /7\.1\.2.*compiler-cli/);
  });
}
test('ignore prereleases, reject deprecated packages, incompatible engines and peers', () => {
  const registry = fixture(pairs[1]);
  const utils = registry['@sdcorejs/utils'];
  for (const [version, extra] of Object.entries({
    '1.3.3': { deprecated: 'withdrawn' }, '1.3.4': { engines: { node: '>=26' } },
    '1.3.5': { peerDependencies: { rxjs: '>=8' } }, '2.0.0-rc.1': {},
  })) utils[version] = { name: '@sdcorejs/utils', version, ...extra };
  const { selected, rejected } = select(registry, runtime);
  assert.equal(selected['@sdcorejs/utils'], '1.3.2');
  for (const reason of ['deprecated', 'node', 'rxjs']) assert.ok(JSON.stringify(rejected).includes(reason));
});
test('missing metadata and an incomplete adapter peer contract fail closed', () => {
  const registry = fixture(pairs[1]);
  delete registry['@angular/material-date-fns-adapter']['22.3.5'].peerDependencies['@angular/material'];
  assert.throws(() => select(registry, runtime), /adapter/);
  delete registry['@angular/core'];
  assert.throws(() => select(registry, runtime), /metadata/);
});
