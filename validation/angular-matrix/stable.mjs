import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { names, select } from './registry.mjs';

const root = resolve(import.meta.dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const save = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const source = 'https://registry.npmjs.org/';
const consumer = 'validation/angular-consumer';
const destination = process.argv[2];
assert.ok(destination && process.env.npm_execpath, 'Use npm --prefix validation/angular-matrix run stable -- <new-directory>');
const target = resolve(root, destination);
const app = join(target, consumer);
const npm = (...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: app, stdio: 'inherit' });
const runtime = {
  node: process.versions.node,
  npm: execFileSync(process.execPath, [process.env.npm_execpath, '--version'], { encoding: 'utf8' }).trim(),
};
assert.equal(runtime.node, readFileSync(join(root, consumer, '.node-version'), 'utf8').trim());

// An exclusive, source-only copy. Never import a baseline lock, node_modules, server or dist.
mkdirSync(target);
for (const file of git('ls-files', '-z').split('\0').filter(Boolean)) {
  if (file === consumer + '/package-lock.json') continue;
  const to = join(target, file);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(root, file), to);
}

const registry = {};
for (let i = 0; i < names.length; i += 4) {
  await Promise.all(names.slice(i, i + 4).map(async name => {
    const response = await fetch(source + name.replace('/', '%2f'), {
      headers: { accept: 'application/vnd.npm.install-v1+json' }, signal: AbortSignal.timeout(60_000),
    });
    assert.ok(response.ok, 'Cannot verify ' + name + ' HTTP ' + response.status);
    const metadata = await response.json();
    assert.ok(metadata.name === name && metadata.versions?.[metadata['dist-tags']?.latest], 'Missing metadata: ' + name);
    registry[name] = metadata.versions;
  }));
}
const { selected, rejected } = select(registry, runtime);
const manifestFile = join(app, 'package.json');
const manifest = read(manifestFile);
const report = {
  date: new Date().toISOString(), source, blueprint: git('rev-parse', 'HEAD').trim(), runtime, selected, rejected,
  metadata: {},
};
for (const [name, version] of Object.entries(selected)) {
  const group = Object.hasOwn(manifest.devDependencies, name) ? 'devDependencies' : 'dependencies';
  manifest[group][name] = version;
  const pkg = registry[name][version];
  report.metadata[name] = {
    deprecated: Boolean(pkg.deprecated), engines: pkg.engines ?? {}, peers: pkg.peerDependencies ?? {},
    integrity: pkg.dist.integrity,
  };
}
save(manifestFile, manifest);
save(join(app, 'selection.json'), report);
console.log(report.date, source, runtime, selected, rejected);
const flags = ['--include=optional', '--engine-strict', '--registry=' + source];
// Let npm place nested optional WASM dependencies, then require a clean strict install from that lock.
npm('install', '--package-lock-only', '--ignore-scripts', ...flags);
const lockFile = join(app, 'package-lock.json');
const lock = read(lockFile);
report.sha256 = { manifest: sha256(manifestFile), lock: sha256(lockFile) };
npm('ci', '--strict-peer-deps', ...flags);
assert.equal(sha256(manifestFile), report.sha256.manifest);
assert.equal(sha256(lockFile), report.sha256.lock);
for (const [name, version] of Object.entries(selected)) {
  const key = 'node_modules/' + name;
  const pkg = read(join(app, key, 'package.json'));
  const installed = lock.packages[key];
  assert.equal(pkg.version, version, name);
  assert.equal(installed.version, version, name);
  assert.ok(installed.integrity && installed.integrity === report.metadata[name].integrity, 'Integrity mismatch: ' + name);
  assert.ok(!installed.deprecated && !pkg.deprecated, 'Deprecated: ' + name);
}
execFileSync(process.execPath, [process.env.npm_execpath, 'ls', '--all'], { cwd: app, stdio: ['ignore', 'ignore', 'inherit'] });
npm('ls', '--depth=0');
report.verified = true;
save(join(app, 'selection.json'), report);
console.log('Verified stable install', report.sha256);
