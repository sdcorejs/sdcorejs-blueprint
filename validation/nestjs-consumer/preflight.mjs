import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import semver from 'semver';
import ts from 'typescript';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const kit = path.dirname(fileURLToPath(import.meta.url));
const core = '@sdcorejs/nestjs';

// Resolve metadata without importing or running the project's code.
function installation(dir, name) {
  try {
    const entry = createRequire(path.join(dir, 'package.json')).resolve(name);
    let current = path.dirname(fs.realpathSync(entry));
    while (current !== path.dirname(current)) {
      const file = path.join(current, 'package.json');
      if (fs.existsSync(file)) {
        const pkg = read(file);
        if (pkg.name === name) return { dir: current, pkg };
      }
      current = path.dirname(current);
    }
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
}

// Static string paths and finite for-of loops only. Never evaluate a contract script.
export function clientPaths(source) {
  const clients = new Set();
  function visit(node, bindings) {
    if (ts.isForOfStatement(node) && ts.isVariableDeclarationList(node.initializer) && ts.isArrayLiteralExpression(node.expression)) {
      const key = node.initializer.declarations[0]?.name;
      if (key && ts.isIdentifier(key) && node.expression.elements.every(ts.isStringLiteralLike)) {
        for (const value of node.expression.elements) visit(node.statement, new Map(bindings).set(key.text, value.text));
        return;
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer) {
      const value = literal(node.initializer, bindings);
      if (value && /^\.\.\/[\w.-]+\/src\/[\w./-]+\.[cm]?[jt]sx?$/.test(value) &&
          !value.slice(3).split('/').includes('..')) clients.add(value);
    }
    ts.forEachChild(node, child => visit(child, bindings));
  }
  function literal(node, bindings) {
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isIdentifier(node)) return bindings.get(node.text);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const left = literal(node.left, bindings);
      const right = literal(node.right, bindings);
      if (left !== undefined && right !== undefined) return left + right;
    }
    if (ts.isTemplateExpression(node)) {
      let text = node.head.text;
      for (const span of node.templateSpans) {
        const value = literal(span.expression, bindings);
        if (value === undefined) return;
        text += value + span.literal.text;
      }
      return text;
    }
  }
  visit(source, new Map());
  return clients;
}

function* sources(dir) {
  if (!fs.existsSync(dir)) return;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'coverage', '.git'].includes(item.name)) continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) yield* sources(file);
    if (item.isFile() && /\.[cm]?[jt]sx?$/.test(item.name) && !file.endsWith('.d.ts')) yield file;
  }
}

export function inspect(dir, extraClients = []) {
  dir = path.resolve(dir);
  const target = installation(kit, core)?.pkg;
  if (!target || target.version !== read(path.join(kit, 'package.json')).dependencies[core]) {
    throw new Error('Install the pinned Blueprint consumer dependencies with npm ci first');
  }
  const app = read(path.join(dir, 'package.json'));
  const lockPath = path.join(dir, 'package-lock.json');
  const lock = fs.existsSync(lockPath) ? read(lockPath).packages : undefined;
  const problems = [], review = [], clients = new Set(extraClients);
  const runtime = installation(dir, core);
  const packages = { [core]: runtime?.pkg.version ?? null };
  const direct = { ...app.devDependencies, ...app.dependencies };
  if (!semver.satisfies(process.version, target.engines.node) ||
      (app.engines?.node && !semver.satisfies(process.version, app.engines.node))) problems.push('NODE_VERSION');
  if (direct[core] !== target.version || packages[core] !== target.version) problems.push('CORE_VERSION');
  if (!lock?.['']) problems.push('NPM_LOCK_REQUIRED');
  for (const [name, expected] of Object.entries({ [core]: target.version, ...target.peerDependencies })) {
    const instance = installation(dir, name);
    packages[name] = instance?.pkg.version ?? null;
    const archive = expected.startsWith('https://');
    const entries = Object.entries(lock ?? {}).filter(([key]) => key === 'node_modules/' + name || key.endsWith('/node_modules/' + name));
    if (!instance) problems.push('MISSING ' + name);
    if (entries.length > 1) problems.push('MULTIPLE_LOCK_ENTRIES ' + name);
    const locked = lock?.['node_modules/' + name];
    const pinned = lock?.['']?.dependencies?.[name] ?? lock?.['']?.devDependencies?.[name];
    if (!locked || locked.version !== packages[name] || pinned !== direct[name]) problems.push('LOCK_MISMATCH ' + name);
    if (name === core) continue;
    if (archive ? locked?.resolved !== expected || (direct[name] && direct[name] !== expected)
      : !semver.satisfies(packages[name] ?? '', expected)) problems.push('PEER_VERSION ' + name);
    if (runtime && instance && installation(runtime.dir, name)?.dir !== instance.dir) {
      problems.push('DI_IDENTITY ' + name);
    }
  }

  for (const folder of ['src', 'scripts', 'test', 'tests']) {
    for (const file of sources(path.join(dir, folder))) {
      const text = fs.readFileSync(file, 'utf8');
      const rel = path.relative(dir, file);
      if (folder === 'scripts' && text.includes('../')) {
        const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
        for (const value of clientPaths(source)) clients.add(value);
      }
      if (folder === 'src' && text.includes('updateRow')) {
        const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
        const hasMethod = source.statements.some(node => ts.isClassDeclaration(node) &&
          node.members.some(member => (ts.isMethodDeclaration(member) || ts.isPropertyDeclaration(member)) &&
            member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) && member.name.text === 'updateRow'));
        if (hasMethod) review.push('CHECK_REPOSITORY ' + rel);
      }
      if (folder === 'scripts' && /\.valueDeclaration\b|\.declarations\b/.test(text)) review.push('CHECK_DTO_GENERATOR ' + rel);
      if (folder.startsWith('test') && text.includes(core + '/package.json') && !text.includes(target.version)) {
        review.push('CHECK_VERSION_ASSERTION ' + rel);
      }
    }
  }
  for (const client of clients) {
    if (!fs.statSync(path.resolve(dir, client), { throwIfNoEntry: false })?.isFile()) problems.push('MISSING_CLIENT ' + client);
  }
  return {
    target: target.version, node: process.version, packages, clients: [...clients].sort(),
    problems: problems.sort(), review: review.sort(),
    scripts: Object.keys(app.scripts ?? {}).filter(key => /^(build|check|contracts|test(:.*)?)$/.test(key)).sort(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [, , dir, ...clients] = process.argv;
    if (!dir) throw new Error('Usage: node preflight.mjs <api-directory> [required-client-file ...]');
    const report = inspect(dir, clients);
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.problems.length ? 1 : 0;
  } catch (error) {
    console.error(error.code ?? error.message);
    process.exitCode = 2;
  }
}
