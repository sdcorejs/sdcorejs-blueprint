# Signals và Component APIs

Trạng thái: bản nháp, chờ review. Áp dụng cho component standalone dùng signal APIs của Angular.

## Quy tắc

Ưu tiên Signals cho trạng thái UI, service cho trạng thái chia sẻ theo vòng đời và RxJS cho luồng bất đồng bộ cần phối hợp hoặc hủy. Đặt service ở page, feature hay root theo phạm vi cần chia sẻ và thời điểm phải xóa state. Chỉ thêm store chuyên dụng khi luồng sự kiện, side effect và nhu cầu truy vết đủ phức tạp.

- Dữ liệu đi xuống bằng `input()`, sự kiện đi lên bằng `output()`.
- `model()` dùng khi cần two-way binding giữa parent và child.
- Giá trị dẫn xuất dùng `computed()`; không dùng `effect()` để đồng bộ một giá trị tính được.
- `output()` là emitter, không phải Signal.
- `viewChild()`/`viewChildren()` là signal query; vẫn có thể chưa có phần tử, phải kiểm tra trước khi dùng.
- Không sửa object của input tại chỗ rồi kỳ vọng signal nhận thay đổi.

## Mẫu

Khi ghép hai nút của ví dụ, đặt Focus số lượng trước Thêm hàng trong DOM. Thêm hàng là hành động chính ở bên phải, theo [thứ tự hành động](../ui-patterns.md#header-có-nhiều-action-và-menu).

<!-- example: src/modules/mdm/features/order/components/order-line/order-line.component.ts -->
```ts
import { Component, ElementRef, computed, input, model, output, viewChild } from '@angular/core';

@Component({
  selector: 'order-line',
  templateUrl: './order-line.component.html',
})
export class OrderLineComponent {
  readonly unitPrice = input.required<number>();
  readonly quantity = model(1);
  readonly total = computed(() => this.unitPrice() * this.quantity());
  readonly added = output<number>();
  readonly #quantityInput = viewChild<ElementRef<HTMLInputElement>>('quantityInput');

  onAdd(): void {
    this.added.emit(this.total());
  }

  focusQuantity(): void {
    this.#quantityInput()?.nativeElement.focus();
  }
}
```

Parent truyền đơn giá, giữ số lượng qua two-way binding và nhận sự kiện:

```html
<order-line [unitPrice]="price()" [(quantity)]="quantity" (added)="onAdded($event)" />
```

## Đúng / Sai

| Đúng | Tránh |
| --- | --- |
| `total = computed(() => price() * quantity())` | `effect(() => total.set(price() * quantity()))` |
| `this.#quantityInput()?.nativeElement.focus()` | Gọi `nativeElement` khi query có thể chưa có phần tử |

## Kiểm tra tự động

`@angular-eslint/prefer-signals`, `@angular-eslint/prefer-output-readonly` và custom rule `local/no-set-in-effect` (warn). Xem [ESLint](eslint.md).

## Demo

Demo chạy thật nằm ở portal-template: `/instruction/modern-angular/signals`.

## Nghiệm thu

- [ ] Giá trị dẫn xuất dùng computed.
- [ ] Sự kiện nghiệp vụ dùng output.
- [ ] Query có guard khi truy cập.
