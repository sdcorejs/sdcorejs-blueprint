# ESLint và ranh giới phụ thuộc

## Phạm vi kiểm tra

Rule `blueprint/module-boundaries` kiểm tra import và re-export tĩnh, import động và require trong cây `src/`. Đi qua `modules/<tên>` hoặc index khi gọi module khác. Không đi thẳng vào repository và controller của module khác. Ngay cả host cũng phải dùng public entry. Trong một module, import trực tiếp file nội bộ.

Giữ chiều phụ thuộc Sales → Identity, MDM, Inventory và MDM → Identity, Inventory. Các module nghiệp vụ có thể dùng shared và infrastructure. Tách việc gọi HTTP ra integration adapter ở worker. Infrastructure và shared không gọi ngược nghiệp vụ. Đổi danh sách theo quyết định kiến trúc của ứng dụng khi thêm module. Mẫu hiểu đường dẫn tương đối, `@modules/` và `@/`. Nếu consumer thêm alias, khai báo cách resolve tương ứng và thêm test âm. Kiểm SQL, token DI và API công khai vẫn cần review.

## Cấu hình chạy được

Bộ kiểm chứng trích file ở cạnh `src/`. Khi áp dụng độc lập, đặt `eslint.config.mjs` ở root, cài ESLint và @typescript-eslint/parser tương thích với TypeScript rồi chạy `npx eslint src --max-warnings=0`. Rule `no-restricted-syntax` giới hạn đọc process.env ở main và cấm gọi forwardRef trực tiếp trong mẫu. Với hệ thống cũ, thu hẹp ngoại lệ theo file có chủ sở hữu và thời hạn cụ thể.

<!-- example: eslint.config.mjs -->
```js
import path from 'node:path';
import parser from '@typescript-eslint/parser';

const root = path.join(import.meta.dirname, 'src');
const allowed = {
  identity: [], inventory: [], mdm: ['identity', 'inventory'],
  sales: ['identity', 'mdm', 'inventory'],
};
const segments = file => path.relative(root, file).replace(/\.(?:[cm]?[jt]s)$/, '').split(path.sep);

const boundaries = {
  meta: { type: 'problem', schema: [], messages: {
    boundary: 'Đi qua public entry theo chiều phụ thuộc đã khai báo.',
    dynamic: 'Không xác minh được đường dẫn module động.',
  } },
  create(context) {
    const [layer, owner] = segments(context.filename);
    function inspect(source) {
      if (!source) return;
      const spec = source.value;
      if (typeof spec !== 'string') return context.report({ node: source, messageId: 'dynamic' });
      let file;
      if (spec.startsWith('@modules/')) file = path.join(root, spec.slice(1));
      else if (spec.startsWith('@/')) file = path.join(root, spec.slice(2));
      else if (spec.startsWith('.') || path.isAbsolute(spec)) file = path.resolve(path.dirname(context.filename), spec);
      else return;
      const [target, module, ...rest] = segments(file);
      const fail = () => context.report({ node: source, messageId: 'boundary' });
      if (target === '..') return fail();
      if (layer === 'shared' && target !== 'shared') return fail();
      if (layer === 'modules' && !['modules', 'shared', 'infrastructure'].includes(target)) return fail();
      if (target !== 'modules' || (layer === 'modules' && module === owner)) return;
      if (!module || (rest.length && !(rest.length === 1 && rest[0] === 'index'))) return fail();
      if (layer === 'modules') {
        if (!allowed[owner]?.includes(module)) fail();
      } else if (layer !== 'app.module') fail();
    }
    return {
      ImportDeclaration(node) { inspect(node.source); },
      ExportNamedDeclaration(node) { inspect(node.source); },
      ExportAllDeclaration(node) { inspect(node.source); },
      ImportExpression(node) { inspect(node.source); },
      TSExternalModuleReference(node) { inspect(node.expression); },
      CallExpression(node) { if (node.callee.name === 'require') inspect(node.arguments[0]); },
    };
  },
};

export default [{
  files: ['**/src/**/*.ts'],
  languageOptions: { parser },
  plugins: { blueprint: { rules: { 'module-boundaries': boundaries } } },
  rules: { 'blueprint/module-boundaries': 'error' },
}, {
  files: ['**/src/**/*.ts'],
  ignores: ['**/src/main.ts'],
  rules: {
    'no-restricted-syntax': ['error',
      { selector: 'MemberExpression[object.name="process"][property.name="env"]', message: 'Inject validated configuration.' },
      { selector: 'CallExpression[callee.name="forwardRef"]', message: 'Check the owner and dependency direction.' },
    ],
  },
}];
```

## Kiểm thử quy tắc

Dùng ESLint trên chính các file đã trích. Kiểm thử riêng với source nhỏ đặt ở đường dẫn giả lập. Một import hợp lệ từ Sales tới MDM phải qua. Đường dẫn sâu, chiều ngược, re-export riêng tư, cấu hình đọc ngoài host và module động không xác định đều phải bị báo lỗi.

## Nghiệm thu

- [ ] Build strict và lint cùng nguồn lấy từ Markdown.
- [ ] Kiểm cả ví dụ được phép và bị chặn, kể cả alias, re-export và import động.
- [ ] Rà quyền tại truy vấn, phạm vi transaction và phụ thuộc qua DI trong review.
