import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const lint = new ESLint({ overrideConfigFile: 'generated/eslint.config.mjs' });
async function rules(code, file = 'modules/sales/features/order/test.ts') {
  const [result] = await lint.lintText(code, { filePath: 'generated/src/' + file });
  return result.messages.map(message => message.ruleId);
}

test('module imports are constrained in both directions, including aliases and re-exports', async () => {
  assert.deepEqual(await rules("import { Directory } from '../../../mdm';"), []);
  assert.deepEqual(await rules("import { OrderPolicy } from './order.policy';"), []);
  assert.deepEqual(await rules("import type { Directory } from '@modules/mdm/index';"), []);
  for (const code of [
    "import { ProductRepository } from '../../../mdm/features/product/product.repository';",
    "export * from '@modules/mdm/features/product/product.mapper';",
    "export { Product } from '@/modules/mdm/features/product/product.entity';",
    "require('../../../identity/features/session/session.module');",
    "import('../../../inventory/features/stock/stock.module');",
    "import foo = require('../../../mdm/mdm.module');",
    "import(name);",
    "import '../../../../workers/outbox.worker';",
  ]) assert.deepEqual(await rules(code), ['blueprint/module-boundaries'], code);
  for (const file of ['modules/inventory/index.ts', 'modules/mdm/index.ts', 'shared/service.ts', 'infrastructure/cache.ts']) {
    assert.deepEqual(await rules("import { SalesModule } from '@modules/sales';", file), ['blueprint/module-boundaries']);
  }
  assert.deepEqual(await rules('const token = process.env.TOKEN;'), ['no-restricted-syntax']);
  assert.deepEqual(await rules('forwardRef(() => X);'), ['no-restricted-syntax']);
});

test('the published src tree lists all and only compiled TypeScript sources', () => {
  const md = readFileSync('../../nestjs/architecture.md', 'utf8').replaceAll('\r\n', '\n');
  const tree = md.split('```text\nsrc/\n')[1].split('\n```')[0];
  const dirs = [];
  const files = [];
  for (const line of tree.split('\n')) {
    dirs.length = (line.length - line.trimStart().length) / 2 - 1;
    if (line.endsWith('/')) dirs.push(line.trim().slice(0, -1));
    else files.push([...dirs, line.trim()].join('/'));
  }
  const actual = readdirSync('generated/src', { recursive: true }).filter(name => name.endsWith('.ts'));
  assert.deepEqual(files.sort(), actual.map(s => s.replaceAll('\\', '/')).sort());
});
