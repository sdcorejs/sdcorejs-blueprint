# Blueprint site

Site HTML tĩnh trình bày lại Markdown trong `ui-patterns/`, `angular/`, `react/` và `nestjs/` bằng hình, từng bước và code explorer. **Markdown là nguồn quy tắc**; site không thêm quy tắc mới. Quy tắc đồng bộ nằm trong [AGENTS.md](../AGENTS.md#đồng-bộ-markdown--ui-bắt-buộc).

## Chạy

Node theo `.node-version` (24.x).

```sh
cd site
npm ci
npm run check:sync   # 10 quy tắc đồng bộ Markdown ↔ UI
npm test             # unit test của bộ đọc Markdown và check:sync
npm run build        # xuất dist/ (tĩnh, không gọi CDN lúc chạy)
npm run serve        # xem dist/ tại http://localhost:4173
npm run test:e2e     # Playwright: sơ đồ thư mục, deep link, bàn phím, 390px, contrast
```

## Trang chủ: sơ đồ thư mục

Site không có sidebar. Trang chủ của mỗi nhóm là một trang duy nhất: cây thư mục bên trái, panel chi tiết bên phải. Bấm một thư mục để xem vai trò (tóm tắt từ Markdown, kèm nguồn), các chủ đề nên đọc và code mẫu trích từ block Markdown. Danh sách “Bạn đang cần” cạnh tiêu đề chọn chủ đề theo công việc. Trang dùng chung cho mọi thư mục, như ESLint hay AGENTS.md, nằm ở “Áp dụng cho mọi thư mục”. Ô tìm trên header tìm theo tên, mô tả và thư mục, không cần gõ dấu.

Ba màu Application (Host ở NestJS), Module và Feature dùng thống nhất cho đường nối của cây, nhãn thư mục và breadcrumb. Chú giải nằm dưới cây. Tầng của một thư mục lấy từ `layers` và cấp `depth` trong `content/map/<stack>.json`.

Mỗi trang chi tiết có breadcrumb `← Sơ đồ thư mục / <thư mục>`; mã trang, số phút đọc và số bước nằm dưới mô tả. Bấm breadcrumb, Back hoặc “Về sơ đồ thư mục” cuối trang sẽ chọn lại đúng thư mục chứa trang vừa đọc. Mọi trang đang hiển thị phải có chỗ trên sơ đồ; `check:sync` báo lỗi nếu thiếu.

## Trang chi tiết

Trang Explorer đặt các bước bên trái và code bên phải.

- Khi `hero` có `type` là `flow`, sơ đồ luồng nằm ngay trên code. `focus` của bước đang xem quyết định chặng nào sáng.
- Dưới code có “Bước trước” và “Bước sau”. Phím ← → vẫn dùng được.
- Trang chỉ có một file thì không hiện cây file.
- Dưới 1100px, thứ tự là các bước, sơ đồ và code, rồi tới Đúng/Sai và kiểm tra tự động.

Ở trang dạng bài đọc, hình loại `shot`, `compare` và `tree` nằm trong cột chính để đọc được chữ. Loại `flow` và `stack` nằm ở cột phụ cùng mục lục. Dưới 1200px, mục lục thu vào phần mở rộng đầu trang.

Khối code có nút “Ngắt dòng”. Lựa chọn này và theme code được nhớ trong trình duyệt. Code hiển thị không dùng ligature để `===` và `=>` giống file nguồn.

## Chuyển nhóm Blueprint

`#/` mở Angular. `#/nextjs` mở Next.js. `#/react` vẫn trỏ tới cùng nhóm. `#/nestjs` mở NestJS. Deep link dùng ID trang duy nhất, ví dụ `#/next-rendering/buoc-2`. URL Angular cũ giữ nguyên. Xem thêm `#/next-public`, `#/next-interactions`, `#/next-operations` và `#/react-spa`. Trang SPA cũ giữ deep link và runner Vite, đã ẩn khỏi điều hướng chính qua `archived`. Header, tìm kiếm, sơ đồ thư mục, mục lục, trước/sau và liên kết nguồn theo nhóm hiện tại.

Nhóm NestJS dùng `stack` bằng `nestjs`. Xem `#/nest-tree` cho cây thư mục, `#/nest-product-data` và `#/nest-product` cho CRUD hai frontend, `#/nest-operations` cho worker, `#/nest-lint` cho ESLint. Từ `#/nest-testing` có thể xem lệnh kiểm chứng PostgreSQL, Product và Sales. Mẫu AGENTS.md ở `#/bp-ai`, `#/next-ai` và `#/nest-ai`. Mỗi mục `template` trỏ tới một AGENTS.template.md của track. Build dùng cùng nguồn để hiển thị, sao chép và tạo file tải về trong `dist/templates/<id>/AGENTS.md`. Không lưu bản tải về trong source.

Trong `page-map.json`, khai báo `"stack": "react"` trên cả group và page của React và Next.js. Khi không khai báo, mặc định là Angular. Build tra mẫu bằng cặp framework và đường dẫn nên hai nhóm dùng được cùng tên `src/modules/mdm/features/product/services/product.model.ts`. Trong cùng một nhóm mỗi đường dẫn chỉ có một block `example`. Dùng fence `tsx` cho JSX có kiểu. Chạy `node scripts/outline.mjs react/nextjs/rendering.md` để tra heading và block.

Đọc luồng lập và duyệt đơn qua `#/bp-order`, `#/react-order` và `#/next-sales`. Hướng dẫn kiểm tra tranh chấp và đối chiếu audit nằm ở `#/next-operations`. Site tĩnh chỉ trình bày mẫu. Chạy Playwright trong hai consumer để tương tác với các phiên kiểm thử.

## UI Patterns

Mở `#/ui-patterns/product-list`. Tab này lấy dữ liệu từ `page-map.json → uiPatterns` qua `scripts/lib/ui-patterns.mjs`. Trang mặc định hiển thị bản xem thử, `/rules` mở bảng chuyển đổi cùng cách chọn giao diện, trạng thái, tham số của màn, yêu cầu của vai trò và `/implementation/nextjs/shadcn-ui/mobile` mở ví dụ cho một tổ hợp cụ thể. Nút Nguồn Markdown cho xem đúng các file trong bản build.

Xem [quy trình thêm framework hoặc DS](../ui-patterns/README.md#thêm-framework-hoặc-design-system). Mỗi bảng Markdown dùng một dòng cho mỗi mã, phân tách vai trò bằng dấu `+`. Bộ đọc kiểm tra khóa duy nhất, mã liên kết, vai trò, block `example` và dấu đồng bộ của từng file. Các ví dụ có nhãn Minh họa. Kiểm thử site chạy trên mô phỏng cục bộ.

## Cấu trúc

| Đường dẫn | Vai trò |
| --- | --- |
| `page-map.json` | Bản đồ trang → `file#heading` nguồn, file code, file minh họa, ảnh và dấu đồng bộ |
| `content/home.json`, `content/react-home.json`, `content/nestjs-home.json` | Trang chủ: tiêu đề, công việc “Bạn đang cần”; quy tắc chung và kiểm chứng đọc trực tiếp từ Markdown |
| `content/map/<stack>.json` | Sơ đồ thư mục của trang chủ: thư mục, vai trò kèm `ref`, code lấy từ Markdown, trang chi tiết và dấu đồng bộ |
| `content/pages/<id>.json` | Nội dung trình bày của từng trang (tóm tắt, hình chính, bước, callout, Đúng/Sai, lint) |
| `content/illustrative/<id>/` | File minh họa chưa có block trong Markdown; luôn hiển thị nhãn “Minh họa” |
| `assets/img/` | Ảnh chụp; nguồn và ngày chụp khai báo trong `page-map.json → images` |
| `scripts/` | `build.mjs`, `check-sync.mjs`, `outline.mjs`, bộ đọc Markdown trong `lib/` |
| `src/` | HTML/CSS/JS phía trình duyệt (vanilla, ES module) |

## page-map.json

```jsonc
{
  "groups": [{ "id": "project-structure", "no": "02", "name": "Project structure", "pages": ["bp-tree", "…"] }],
  "pages": {
    "bp-routes": {
      "no": "BP-05",
      "title": "Routes & route có ID",
      "layout": "explorer",                       // explorer (2a) | doc (1a)
      "sources": ["angular/project-structure/routes.md#contract-vào-route-có-id"],
      "checklist": "angular/project-structure/README.md#kiểm-tra-trước-bàn-giao", // mục Nghiệm thu / Kiểm tra trước bàn giao, hoặc null
      "files": {
        "p-routes": { "example": "src/modules/mdm/features/product/routes.ts" },          // block <!-- example: … -->
        "detail-route": { "block": "angular/project-structure/routes.md#permission-theo-consumer", "index": 0,
                          "name": "detail-route.ts", "note": "Mã giả trong routes.md" },   // block thứ index ngay dưới heading
        "p-detail-ts": { "illustrative": "illustrative/bp-routes/detail.component.ts",
                         "path": "src/modules/mdm/features/product/pages/detail/detail.component.ts" },
        "app-dir": { "role": "Shell, navigation, auth, cấu hình triển khai", "owner": "Application",
                     "path": "src/app/", "ref": "angular/project-structure/README.md#quyền-sở-hữu" } // thẻ mô tả, không có code
      },
      "illustrative": ["p-detail-ts"],            // bắt buộc liệt kê mọi file minh họa
      "locks": { "…": "sha256-…" }                // do npm run sync:accept ghi, không sửa tay
    }
  },
  "hidden": [{ "file": "angular/…md", "reason": "…" }],
  "images": { "assets/img/portal-list.png": { "source": "…", "capturedAt": "2026-11-05", "stale": false } }
}
```

Anchor dùng slug của GitHub. In danh sách anchor và block của một file:

```sh
node scripts/outline.mjs angular/project-structure/routes.md
```

## content/pages/&lt;id&gt;.json

```jsonc
{
  "desc": "Một câu mô tả trang.",
  "minutes": 8,
  "movedFrom": "I-03 · I-04",                     // mã trang portal-template cũ, hoặc null
  "tldr": ["…", "…", "…"],                        // đúng 3 ý
  "hero": { "type": "flow", "label": "…", "items": [{ "t": "Guard", "s": "canActivateChild" }] },
  "steps": [{
    "title": "Resolve entity",
    "ref": "angular/project-structure/routes.md#contract-vào-route-có-id",  // bắt buộc
    "text": "Diễn đạt lại câu trong ref; hỗ trợ `code` và **đậm**.",
    "file": "resolver-call", "lines": [1, 3],     // highlight; Doc có thể thêm "range": [a, b] để chỉ hiện đoạn
    "focus": [2],                                 // index phần tử hero sáng lên
    "must": { "quote": "câu nguyên văn trong ref chứa MUST/phải/bắt buộc" },
    "should": { "quote": "câu nguyên văn trong ref chứa SHOULD/nên/ưu tiên/mặc định" },
    "callouts": [{ "kind": "tip|info|warn", "text": "…", "ref": "mặc định = ref của bước", "quote": "bắt buộc với warn" }],
    "result": "Kết quả nhìn thấy được."
  }],
  "do": { "text": "…", "ref": "…" },
  "dont": { "text": "…", "ref": "…", "quote": "câu cấm nguyên văn", "rule": "tên rule ESLint chặn, nếu có" },
  "lint": [{ "rule": "no-restricted-imports", "status": "on|config|custom", "note": "…" },
           { "status": "external", "note": "Kiểm bằng review" }],
  "demo": { "url": "https://…", "label": "…", "img": "assets/img/…" }
}
```

Hero: `flow` (items `{t, s}`), `tree` (items `{t}` mỗi dòng), `shot` (`img`, `ratio`, `alt`, items `{t, x, y}` là pin), `stack` (items `{t, s}` xếp chồng), `compare` (items `{role, ok, bad}`). Phiên bản Angular/TypeScript/Core viết bằng `{angular}`, `{typescript}`, `{core}`. React, Next.js và TypeScript của React dùng `{react}`, `{next}`, `{reactTypescript}`. Build thay biến bằng phiên bản trong `validation/`.

## content/map/&lt;stack&gt;.json

```jsonc
{
  "start": "product",                              // thư mục được chọn khi mở trang chủ
  "layersRef": "angular/project-structure/README.md#quyền-sở-hữu",
  "layers": [{ "key": "app", "tag": "Application", "text": "Bố cục, navigation, auth, cấu hình triển khai" }],
  "nodes": [{
    "id": "product-routes",
    "path": "routes.ts", "depth": 2, "file": true,  // depth tăng tối đa 1; đường dẫn đầy đủ = nối path của các cấp trên
    "layer": "feature",                             // tùy chọn, phải có trong layers
    "title": "Routes của feature",
    "note": "'' · create · :id · :id/update",       // một dòng dưới tên thư mục
    "text": "Diễn đạt lại câu trong ref; hỗ trợ `code`.",
    "ref": "angular/project-structure/routes.md#contract-vào-route-có-id",  // bắt buộc, đúng framework
    "code": { "example": "src/modules/mdm/features/product/routes.ts" },   // hoặc { "block", "index", "name", "range": [a, b] }
    "pages": ["bp-routes", "bp-permission"]         // trang đầu tiên là chủ đề chính: breadcrumb của trang đó trỏ về đây
  }],
  "common": ["bp-naming", "bp-lint"],              // “Áp dụng cho mọi thư mục”
  "locks": { "…": "sha256-…" }                      // do npm run sync:accept ghi, không sửa tay
}
```

`check:sync` kiểm cho sơ đồ: `ref` tồn tại và đúng framework, code chỉ lấy từ block `example` hoặc block Markdown (không dùng file minh họa), `range` nằm trong block, trang tồn tại cùng framework và không thuộc nhóm lưu trữ, mọi trang đang hiển thị có chỗ trên sơ đồ, không viết cứng phiên bản và dấu đồng bộ của từng mục nguồn. Sơ đồ không dùng badge MUST/Tránh; quy tắc bắt buộc nằm trong trang chi tiết.

## Khi đổi Markdown

1. Sửa Markdown.
2. `npm run check:sync` báo trang và sơ đồ thư mục nào phụ thuộc phần vừa đổi (file, heading, block).
3. Rà và sửa trang hoặc `content/map/<stack>.json` trong cùng PR; chạy lại `npm run check:sync`.
4. Khi trang đã khớp, `npm run sync:accept` ghi lại dấu đồng bộ.

`--no-locks` và `--page=<id>` chỉ dùng khi đang soạn; CI luôn chạy đủ.
