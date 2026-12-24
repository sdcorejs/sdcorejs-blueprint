// Runs the ESLint files published in eslint.md: the Angular samples must be clean
// and every documented mistake must be reported by the rule that claims it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import angular from 'angular-eslint';
import { ESLint } from 'eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const service = 'src/modules/mdm/features/product/services/product.service.ts';
const routes = 'src/app/app.routes.ts';
const html = 'src/case.component.html';
const naming = '@typescript-eslint/naming-convention';
const syntax = 'no-restricted-syntax';
const component = "import { Component, computed, effect, input, signal } from '@angular/core';\n";

// [what, file, code, rules expected]
const cases = [
  ['route data and a frontend code', routes, "export const routes = [{ data: { permission: 'MDM_PRODUCT_C_LIST' } }];", []],
  ['an entity with several words', routes, "export const routes = [{ data: { permission: 'MDM_PRODUCT_CATEGORY_C_LIST' } }];", []],
  ['a backend code in the UI', routes, "export const routes = [{ data: { permission: 'MDM_PRODUCT_A_LIST' } }];", [syntax]],
  ['a code in the wrong order', routes, "export const routes = [{ data: { permission: 'MDM_C_PRODUCT_LIST' } }];", [syntax]],
  ['generic variable names', service, 'export function readFirst(data: string) { const item = data; return item; }', [naming, naming]],
  ['option lists in upper case', service, "export const PRODUCT_STATUS_OPTIONS = ['active'];", []],
  ['a singular array', service, "export const product = ['active'];", [naming]],
  ['a function named after a thing', service, 'export function customer() { return 1; }', [naming]],
  ['a verb only as a prefix of another word', service, 'export function total() { return 1; }', [naming]],
  ['a URL builder', service, "export function resourceUrl() { return '/a'; }", []],
  ['a boolean without a prefix', service, 'export function save(valid: boolean) { return valid; }', [naming]],
  ['keys of an API owned by someone else', service, 'export const productOptions = { emitEvent: false, items: [1] };', []],
  ['type prefixes', service, 'export interface IProduct { id: string }\nexport type TProduct = { id: string };', [naming, naming]],
  ['a private constructor', service, 'export class Money { private constructor() { void 0; } static create() { return new Money(); } }', []],
  ['private members', service, 'export class Money { private amount = 1; private read() { return this.amount; } }', [syntax, syntax]],
  ['a service built by hand', service, 'class PriceService {}\nexport const prices = { current: new PriceService() };', [syntax]],
  ['a promise nobody waits for', service, 'export async function load() { await 1; }\nload();', ['@typescript-eslint/no-floating-promises']],
  ['boolean signals without a prefix', service, component + `@Component({ selector: 'app-a', template: '' }) export class A {
    readonly saving = signal(false);
    readonly open = input.required<boolean>();
    readonly empty = computed(() => this.saving() === false);
  }`, Array(3).fill('local/signal-boolean-prefix')],
  ['boolean signals with a prefix', service, component + `@Component({ selector: 'app-a', template: '' }) export class A {
    readonly isSaving = signal(false);
    readonly loading = signal(true);
    readonly name = input('');
  }`, []],
  ['constructor injection', service, component + `import { Router } from '@angular/router';
  @Component({ selector: 'app-a', template: '' }) export class A { constructor(readonly router: Router) {} }`,
  ['@angular-eslint/prefer-inject']],
  ['a decorated input', service, `import { Component, Input } from '@angular/core';
  @Component({ selector: 'app-a', template: '' }) export class A { @Input() name = ''; }`, ['@angular-eslint/prefer-signals']],
  ['an output that can be replaced', service, `import { Component, output } from '@angular/core';
  @Component({ selector: 'app-a', template: '' }) export class A { saved = output<string>(); }`, ['@angular-eslint/prefer-output-readonly']],
  ['a computed value written from an effect', service, component + `@Component({ selector: 'app-a', template: '' }) export class A {
    readonly price = signal(1);
    readonly total = signal(0);
    constructor() { effect(() => this.total.set(this.price() * 2)); }
  }`, ['local/no-set-in-effect']],
  ['a Map updated from an effect', service, component + `@Component({ selector: 'app-a', template: '' }) export class A {
    readonly price = signal(1);
    readonly #seen = new Map<string, number>();
    constructor() { effect(() => { this.#seen.set('price', this.price()); }); }
  }`, []],
  ['a feature imported past its entry', routes, "export { routes } from '../modules/mdm/features/product/routes';", ['no-restricted-imports']],
  ['the environment imported by a module', service, "export { environment } from '../../../../../environments/environment';", ['no-restricted-imports']],
  ['an accessible template', html, '<iframe title="A" src="/a"></iframe><iframe [title]="name" src="/a"></iframe><button type="button">A</button>', []],
  ['an iframe without a title', html, '<iframe src="/a"></iframe>', ['local/iframe-has-title']],
  ['a button without a type', html, '<button>A</button>', ['@angular-eslint/template/button-has-type']],
  ['a permission call while rendering', html, "@if (permission.hasPermission('A')) { <p>A</p> }", ['local/no-permission-call-in-template']],
  ['the same call in an inline template', service, component + `@Component({ selector: 'app-a',
    template: '<p [hidden]="permission.hasPermission(1)">A</p>' }) export class A {}`, ['local/no-permission-call-in-template']],
];

export async function verifyLint({ generated, document, samples }) {
  const files = [...document.matchAll(/^<!-- example: ([\w./-]+\.mjs) -->\n```js\n([\s\S]*?)^```$/gm)];
  assert.deepEqual(files.map(([, name]) => name).sort(), ['eslint-rules/index.mjs', 'eslint.blueprint.mjs']);
  for (const [, name, code] of files) {
    fs.mkdirSync(path.dirname(path.join(generated, name)), { recursive: true });
    fs.writeFileSync(path.join(generated, name), code);
  }
  fs.writeFileSync(path.join(generated, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'es2022', module: 'es2022', moduleResolution: 'bundler', lib: ['es2022', 'dom'],
      strict: true, experimentalDecorators: true, skipLibCheck: true, noEmit: true,
    },
    include: ['src'],
  }));
  const { default: blueprint } = await import(pathToFileURL(path.join(generated, 'eslint.blueprint.mjs')));
  const eslint = new ESLint({
    cwd: generated,
    overrideConfigFile: true,
    overrideConfig: [
      // What a consumer already has before it appends the Blueprint part.
      ...defineConfig(
        { files: ['**/*.ts'], extends: [tseslint.configs.recommended, angular.configs.tsRecommended],
          processor: angular.processInlineTemplates,
          languageOptions: { parserOptions: { tsconfigRootDir: generated } } },
        { files: ['**/*.html'], extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility] },
      ),
      ...blueprint,
    ],
  });
  const describe = result => result.messages.map(({ ruleId, line, message }) =>
    path.relative(generated, result.filePath) + ':' + line + ' ' + ruleId + ' ' + message);

  const results = await eslint.lintFiles(samples);
  assert.equal(results.length, samples.length);
  assert.deepEqual(results.flatMap(describe), [], 'The published samples must satisfy the published rules');

  // Other recommended rules may also comment on a snippet. Only the published rules are asserted.
  const published = new Set(blueprint.flatMap(part => Object.keys(part.rules ?? {})));
  const seen = new Set();
  for (const [what, file, code, expected] of cases) {
    const [result] = await eslint.lintText(code, { filePath: path.join(generated, file) });
    assert.ok(result.messages.every(message => message.ruleId), what + ': ' + describe(result));
    const found = result.messages.map(message => message.ruleId).filter(id => published.has(id));
    assert.deepEqual(found.sort(), [...expected].sort(), what + ': ' + describe(result));
    found.forEach(id => seen.add(id));
  }
  assert.deepEqual([...published].filter(id => !seen.has(id)), [], 'Every published rule needs a case that triggers it');
  return { samples: samples.length, cases: cases.length, rules: published.size };
}
