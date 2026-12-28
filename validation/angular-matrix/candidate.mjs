import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Reproduce #28 without selecting a new stable version or installing anything in this checkout.
const [host, destination] = process.argv.slice(2);
assert.ok(['default', 'initializer'].includes(host) && destination,
  'Usage: node validation/angular-matrix/candidate.mjs <default|initializer> <new-directory>');
const root = resolve(import.meta.dirname, '../..');
const target = resolve(destination);
const consumer = 'validation/angular-consumer';
const app = join(target, consumer);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();
const sha256 = data => createHash('sha256').update(data).digest('hex');
const raw = 'https://raw.githubusercontent.com/sdcorejs/';
const blueprint = raw + 'sdcorejs-blueprint/';
const inputs = blueprint + '9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/default/';
const core = raw + 'sdcorejs-angular/826844e82aa5abc293628a296779f5a636a5b99b/';
const file = 'sdcorejs-angular-22.3.16.tgz';
const digest = '1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c';

async function verified(url, expected) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  assert.ok(response.ok, url + ' HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(sha256(bytes), expected, 'SHA-256 mismatch: ' + url);
  return bytes;
}

assert.equal(process.versions.node, readFileSync(join(root, consumer, '.node-version'), 'utf8').trim());
mkdirSync(target); // Fail if it exists, including a baseline, stable or previous candidate directory.
const [tarball, manifest, lock] = await Promise.all([
  verified(core + file, digest),
  verified(inputs + 'package.json', '4ff5d4ce8b36463a1ca105e38ba72fe9173c020420c3f06bc73e15c3590dd2c0'),
  verified(inputs + 'package-lock.json', '81ae263ca3222167db4d50673f1f140ebafd8d20aa0d4386d61453271cf08680'),
]);
const entry = JSON.parse(lock).packages['node_modules/@sdcorejs/angular'];
assert.equal(entry.version, '22.3.16');
assert.equal(entry.resolved, 'file:' + file);
assert.equal(entry.integrity, 'sha512-' + createHash('sha512').update(tarball).digest('base64'));
assert.equal(JSON.parse(manifest).dependencies['@sdcorejs/angular'], entry.resolved);

// Both hosts use this checkout's consumer scripts. Only the trial dependency set is pinned.
const pkg = JSON.parse(manifest);
pkg.scripts = JSON.parse(readFileSync(join(root, consumer, 'package.json'), 'utf8')).scripts;
for (const name of git('ls-files', '-z').split('\0').filter(Boolean)) {
  const to = join(target, name);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(root, name), to);
}
writeFileSync(join(app, file), tarball);
writeFileSync(join(app, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
writeFileSync(join(app, 'package-lock.json'), lock);
const main = join(app, 'src/main.ts');
if (host === 'default') {
  writeFileSync(main, await verified(blueprint + 'b78ae149071b4f0581f4323bc76bc20dd791fa2c/' + consumer + '/src/main.ts',
    'de0bae07e2d78da72f9d8ee1277b6aa9979d63df4cabe2737f8479f8a14290e8'));
}
console.log({ host, blueprint: git('rev-parse', 'HEAD'), core: entry.version, tarball: digest,
  lock: sha256(lock), main: sha256(readFileSync(main)) });
