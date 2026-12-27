import assert from 'node:assert/strict';
import semver from 'semver';

// Test the Angular consumer stack. Tooling (Playwright, Vitest and @types/node) stays on its manifest.
const groups = [
  ['@angular/core', '@angular/common', '@angular/compiler', '@angular/compiler-cli', '@angular/forms',
    '@angular/router', '@angular/platform-browser', '@angular/animations'],
  ['@sdcorejs/angular'],
  ['@angular/build', '@angular/cli'],
  ['@angular/material', '@angular/cdk', '@angular/material-date-fns-adapter'],
  ['typescript'], ['rxjs'], ['@sdcorejs/utils'], ['tslib'], ['date-fns'],
];
export const names = groups.flat();
const requiredPeers = {
  '@angular/compiler-cli': ['typescript'],
  '@sdcorejs/angular': ['@angular/core', '@angular/material-date-fns-adapter'],
  '@angular/material-date-fns-adapter': ['@angular/material', 'date-fns'],
};

function incompatible(packages, runtime) {
  for (const pkg of Object.values(packages)) {
    if (pkg.deprecated) return pkg.name + ' deprecated';
    for (const [engine, value] of Object.entries(runtime)) {
      const range = pkg.engines?.[engine];
      if (range && !semver.satisfies(value, range)) return pkg.name + ' needs ' + engine + ' ' + range;
    }
    for (const [name, range] of Object.entries(pkg.peerDependencies ?? {})) {
      if (packages[name] && !semver.satisfies(packages[name].version, range)) {
        return pkg.name + ' needs ' + name + ' ' + range;
      }
    }
  }
}

export function select(registry, runtime) {
  for (const name of names) assert.ok(registry[name] && Object.keys(registry[name]).length, 'Missing metadata for ' + name);
  const candidates = groups.map(([name]) => Object.keys(registry[name])
    .filter(v => semver.valid(v) && !semver.prerelease(v)).sort(semver.rcompare));
  const rejected = [];
  function resolve(index, selected) {
    if (index === groups.length) return selected;
    const group = groups[index];
    const [leader] = group;
    for (const version of candidates[index]) {
      const next = { ...selected };
      const missing = group.find(name => !registry[name][version]);
      let reason = missing && 'no matching ' + missing;
      if (!reason) {
        for (const name of group) {
          const pkg = registry[name][version];
          assert.ok(pkg.name === name && pkg.version === version, 'Invalid metadata for ' + name);
          for (const peer of requiredPeers[name] ?? []) {
            assert.ok(semver.validRange(pkg.peerDependencies?.[peer]), 'Missing peer metadata: ' + name + ' → ' + peer);
          }
          next[name] = pkg;
        }
        reason = incompatible(next, runtime);
      }
      if (!reason) {
        const solution = resolve(index + 1, next);
        if (solution) return solution;
        reason = 'no compatible peer set';
      }
      rejected.push({ name: leader, version, reason });
    }
  }
  const solution = resolve(0, {});
  assert.ok(solution, 'No compatible stable Angular stack. ' + JSON.stringify(rejected.slice(0, 5)));
  return { selected: Object.fromEntries(names.map(name => [name, solution[name].version])), rejected };
}
