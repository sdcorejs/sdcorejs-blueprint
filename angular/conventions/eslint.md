# ESLint cho quy ước Blueprint

Trạng thái: bản nháp, chờ review. Blueprint liệt kê rule; consumer ghép vào `eslint.config.js` của mình. Rule mới bật ở mức `warn`, sửa code hiện có cho sạch rồi mới nâng `error`.

## Trạng thái rule

| Quy ước | Rule | Trạng thái |
| --- | --- | --- |
| Output không tiền tố on, không trùng sự kiện native | @angular-eslint/no-output-on-prefix · no-output-native | Có trong tsRecommended |
| Không dùng any | @typescript-eslint/no-explicit-any | Có trong recommended |
| Ảnh có alt, không div (click), th scope | template/alt-text · click-events-have-key-events · table-scope | Có trong templateAccessibility |
| Hàm bắt đầu bằng động từ; boolean, array, Type/Enum | @typescript-eslint/naming-convention | Cấu hình thêm, type-aware |
| Biến và tham số không tên data, info, item, obj | @typescript-eslint/naming-convention | Cấu hình thêm |
| Private member dùng # | no-restricted-syntax | Cấu hình thêm |
| Promise phải được xử lý | @typescript-eslint/no-floating-promises | Cấu hình thêm, type-aware |
| Host không import features/; module không import environments | no-restricted-imports | Cấu hình thêm |
| inject() thay constructor; không new …Service() | @angular-eslint/prefer-inject · no-restricted-syntax | Cấu hình thêm |
| Signal input/query; output readonly | @angular-eslint/prefer-signals · prefer-output-readonly | Cấu hình thêm |
| Mã quyền trên UI MODULE_ENTITY_C_ACTION | no-restricted-syntax | Cấu hình thêm |
| button có type | template/button-has-type | Cấu hình thêm |
| Boolean trong signal/computed/input có tiền tố | local/signal-boolean-prefix | Custom rule |
| Không .set() trong effect() | local/no-set-in-effect | Custom rule |
| iframe có title | local/iframe-has-title | Custom rule |
| Template không gọi hasPermission() | local/no-permission-call-in-template | Custom rule |
| Không ::ng-deep, không mã màu hex trong scss feature | Stylelint | Ngoài ESLint, đề xuất riêng |

## Phần bổ sung cho eslint.config.js

Lưu hai file dưới đây ở gốc dự án, rồi nối vào cuối cấu hình đang có. Cấu hình đó phải nạp sẵn `tsRecommended`, `templateRecommended`, `templateAccessibility` và `processInlineTemplates` của angular-eslint. Với `eslint.config.js` dạng CommonJS, dùng `require('./eslint.blueprint.mjs').default` trên Node 22.12 trở lên.

```js
import blueprint from './eslint.blueprint.mjs';
export default defineConfig([...current, ...blueprint]);
```

<!-- example: eslint.blueprint.mjs -->
```js
import local from './eslint-rules/index.mjs';

// Existing projects start with warnings. Change to 'error' once the code is clean.
const level = 'warn';

const verbs = [
  'get', 'fetch', 'read', 'list', 'detail', 'find', 'search', 'load', 'open', 'close',
  'create', 'update', 'delete', 'remove', 'archive', 'restore', 'set', 'save', 'add', 'edit', 'change', 'reset', 'clear',
  'submit', 'approve', 'reject', 'send', 'import', 'export', 'print', 'upload', 'download',
  'on', 'handle', 'focus', 'select', 'toggle', 'show', 'hide', 'register', 'unregister', 'provide',
  'to', 'format', 'convert', 'map', 'parse', 'build', 'normalize', 'validate', 'check', 'transform', 'write',
  'is', 'has', 'should', 'can', 'ng',
].join('|');

export default [
  { plugins: { local } },
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/naming-convention': [level,
        // Only names this code declares. Keys of an object literal belong to the API that receives it.
        { selector: ['variable', 'parameter', 'classProperty'], types: ['boolean'],
          format: ['PascalCase'], prefix: ['is', 'has', 'should', 'can'],
          filter: { regex: '^(loading|disabled|readonly)$', match: false } },
        { selector: ['variable', 'parameter', 'classProperty', 'typeProperty'], types: ['array'],
          format: ['camelCase', 'UPPER_CASE'],
          custom: { regex: '(s|S|List|LIST|Collection)$', match: true },
          filter: { regex: '^children$', match: false } },
        { selector: ['variable', 'parameter'], format: null,
          custom: { regex: '^(data|info|item|obj)$', match: false } },
        { selector: ['function', 'classMethod'], format: ['camelCase'],
          custom: { regex: `^(${verbs})(?![a-z])|^(url|path)$|(Url|Path)$`, match: true } },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'interface', format: ['PascalCase'], custom: { regex: '^I[A-Z]', match: false } },
        { selector: 'typeAlias', format: ['PascalCase'], custom: { regex: '^T[A-Z]', match: false } },
        { selector: 'enumMember', format: ['PascalCase'] },
      ],
      '@typescript-eslint/no-floating-promises': level,
      '@angular-eslint/prefer-inject': level,
      '@angular-eslint/prefer-signals': level,
      '@angular-eslint/prefer-output-readonly': level,
      'no-restricted-syntax': [level,
        // Routes and UI take the frontend code (C). An entity can have several words.
        { selector: "Property[key.name='permission'] > Literal:not([value=/^[A-Z0-9]+(_[A-Z0-9]+)+_C_[A-Z0-9_]+$/])",
          message: 'Mã quyền MODULE_ENTITY_C_ACTION · conventions/permission.md' },
        { selector: 'NewExpression[callee.name=/Service$/]',
          message: 'Dùng inject() · project-structure/configuration.md' },
        // A constructor cannot be written with #.
        { selector: "PropertyDefinition[accessibility='private'], MethodDefinition[accessibility='private'][kind!='constructor']",
          message: 'Private member dùng # · conventions/naming.md' },
      ],
      'local/signal-boolean-prefix': level,
      'local/no-set-in-effect': level,
    },
  },
  {
    files: ['src/app/**/*.ts'],
    rules: { 'no-restricted-imports': [level, { patterns: [
      { group: ['**/modules/*/features/**', '@modules/*/features/**'], message: 'Import từ public entry · project-structure/README.md' },
    ] }] },
  },
  {
    files: ['src/modules/**/*.ts'],
    rules: { 'no-restricted-imports': [level, { patterns: [
      { group: ['@app/**', '**/app/shared/**', '**/app/core/**'], message: 'Module không phụ thuộc source nội bộ của Application' },
      { group: ['**/environments/*'], message: 'Nhận cấu hình qua provide<Module>Configuration · configuration.md' },
    ] }] },
  },
  {
    files: ['**/*.html'],
    rules: {
      '@angular-eslint/template/button-has-type': level,
      'local/iframe-has-title': level,
      'local/no-permission-call-in-template': level,
    },
  },
];
```

## Rule riêng của Blueprint

Bốn rule dưới đây kiểm phần mà rule có sẵn không thấy. Chúng dựa trên cú pháp, không cần thông tin kiểu.

<!-- example: eslint-rules/index.mjs -->
```js
const docs = 'https://github.com/sdcorejs/sdcorejs-blueprint/blob/main/angular/conventions/';
const rule = (page, message, visit) => ({
  meta: { type: 'suggestion', schema: [], docs: { url: docs + page }, messages: { found: message } },
  create: context => visit(node => context.report({ node, messageId: 'found' })),
});

const signals = new Set(['signal', 'computed', 'linkedSignal', 'input', 'model']);
const comparisons = new Set(['!', '===', '!==', '<', '<=', '>', '>=', 'in', 'instanceof']);

// Without type information: a <boolean> argument, a literal, or an expression that must be boolean.
function holdsBoolean(call) {
  if (call?.type !== 'CallExpression') return false;
  if (!signals.has(call.callee.name ?? call.callee.object?.name)) return false;
  const type = call.typeArguments?.params[0];
  if (type) return type.type === 'TSBooleanKeyword';
  const first = call.arguments[0];
  const value = first?.type === 'ArrowFunctionExpression' ? first.body : first;
  return typeof value?.value === 'boolean' || comparisons.has(value?.operator);
}

export default { rules: {
  'signal-boolean-prefix': rule('naming.md#boolean', 'Boolean có tiền tố is, has, should hoặc can.', report => {
    const check = (key, value) => {
      if (holdsBoolean(value) && !/^((is|has|should|can)[A-Z]|(loading|disabled|readonly)$)/.test(key.name)) report(key);
    };
    return {
      PropertyDefinition: node => check(node.key, node.value),
      VariableDeclarator: node => check(node.id, node.init),
    };
  }),
  // One argument: a signal. Map.set takes two.
  'no-set-in-effect': rule('signals.md', 'Dùng computed() cho giá trị tính được.', report => ({
    "CallExpression[callee.name='effect'] CallExpression[callee.property.name='set'][arguments.length=1]": report,
  })),
  'iframe-has-title': rule('accessibility.md', 'iframe cần title.', report => ({
    "Element[name='iframe']": node => {
      if (![...node.attributes, ...node.inputs].some(attribute => attribute.name === 'title')) report(node);
    },
  })),
  'no-permission-call-in-template': rule('permission.md', 'Dùng *sdPermission.', report => ({
    ":matches(Call, SafeCall)[receiver.name='hasPermission']": report,
  })),
} };
```

## Lưu ý

- Rule `naming-convention` cho boolean/array và `no-floating-promises` cần lint type-aware. Đo thời gian `npm run lint` trước và sau khi bật.
- `naming-convention` chỉ thấy kiểu `WritableSignal<boolean>`, không thấy boolean bên trong. Custom rule `local/signal-boolean-prefix` bù phần này. Rule không thấy `computed()` gọi hàm khác hoặc ghép bằng `&&`, `||`. Các trường hợp đó kiểm khi review.
- Chỉ `no-restricted-*` cho đổi message. Custom rule đặt `meta.docs.url` trỏ về trang Blueprint tương ứng.
- Danh sách động từ cho tên hàm là danh sách mở. Bổ sung vào `verbs` khi gặp trường hợp hợp lệ, không tắt rule.
- Tên `data`, `item`, `info`, `obj` chỉ bị chặn khi là biến hoặc tham số. Khóa của object như `data` trong route do API nhận quyết định.
- Mô hình đơn hàng dùng chung với React theo quy ước của nhóm React. Bộ kiểm chứng không áp rule đặt tên Angular lên các file đó.

## Kiểm chứng

- [validation/angular-foundation](../../validation/angular-foundation/README.md) trích block Markdown, type-check, kiểm DI/HTTP. Bộ này cũng chạy cấu hình ESLint ở trên. Mẫu Angular phải sạch, còn các ví dụ sai phải bị bắt đúng rule.
- [validation/angular-consumer](../../validation/angular-consumer/README.md) chạy Core UI thật, production AOT, router integration và Playwright trên CI.
- Code fixture/typecheck không thay bằng chứng E2E.
