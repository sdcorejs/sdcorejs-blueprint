# Cấu trúc ứng dụng React

## Application, module và feature

Đặt code ở phạm vi nhỏ nhất quyết định hành vi. Ví dụ Sales dùng bộ chọn Customer thì Customer vẫn sở hữu dữ liệu và cách tra cứu. Chỉ công bố component cùng kiểu cần thiết. Không đưa nghiệp vụ vào shared chỉ vì có hai nơi dùng.

```text
src/
  app/                             # Next.js sở hữu URL, layout, loading và lỗi
    mdm/product/
      page.tsx
      create/page.tsx
      [id]/page.tsx
      [id]/update/page.tsx
    api/product/[id]/stock/route.ts
  server/                          # Ghép cấu hình riêng và phiên của host
  modules/mdm/features/product/
    index.ts                       # Contract dùng chung
    client.ts                      # Điểm vào UI tương tác
    components/
      product-form.tsx
      stock-check.tsx
    services/
      product.model.ts
      product.service.ts
```

Page ít logic có thể ghép trực tiếp trong `app/`. Khi một màn hình đủ lớn, đưa nội dung nghiệp vụ vào `features/product/pages/detail/` hoặc `pages/list/`. Route chỉ đọc tham số và ghép dependency. Với SPA, router của host sở hữu đăng ký route, loader, hủy request và trang lỗi. Giữ nguyên API feature khi đổi router. Không tạo sẵn thư mục rỗng hoặc ép đổi cấu trúc hợp lệ của dự án cũ.

## Public API

Consumer ngoài feature dùng tên đã công bố. Trong feature ưu tiên import tương đối trực tiếp. Tách entry tương tác khỏi code server để tránh kéo dependency sai môi trường. Không import file riêng của host hoặc feature khác. Kiểm tra cả đồ thị import vì alias chỉ rút ngắn đường dẫn.

<!-- example: src/modules/mdm/features/product/index.ts -->
```ts
export { createProductService, ProductError } from './services/product.service';
export { productId, productName, productFilter, productQuery } from './services/product.model';
export type { ProductDto, SaveState, EditProduct, WriteIntent } from './services/product.model';
```

## Cấu hình và tài nguyên

Host cấp hàm HTTP qua tham số cho [service](services.md). Đặt theme, locale hoặc trạng thái chia sẻ của một nhánh UI trong Context nếu nhiều tầng thực sự cần. Provider dùng hook nằm phía client. Không lưu phiên hay cấu hình thay đổi theo request trong singleton. Thử mở thẳng Sales ở phiên mới để phát hiện provider chỉ tồn tại dưới Customer.

Tên component dùng PascalCase, file nghiệp vụ dùng kebab-case, file đặc biệt của router giữ tên Next.js. Đặt CSS Module và ảnh import cạnh component, tài nguyên dùng chung ở module sở hữu. Dùng `public/mdm/product/` cho URL tĩnh công khai cần ổn định. Tài liệu có quyền truy cập đi qua server kiểm quyền. Không đặt secret hay fixture trong public. Chỉ tách package dùng chung khi có consumer độc lập và contract rõ.

## Nghiệm thu

- [ ] Route mới không kéo code riêng của host vào feature.
- [ ] Mở trực tiếp feature vẫn nhận đúng cấu hình.
- [ ] Asset công khai không lẫn dữ liệu cần quyền.
