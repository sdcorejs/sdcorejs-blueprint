# Services và model

## Phạm vi

Code dưới đây minh họa configuration, service scope, typed HTTP, resource URL và mapping request danh sách dùng `PagingReq` của `@sdcorejs/utils`. Nó không phải một generic CRUD framework và không định nghĩa API backend thật.

Nếu project đã dùng SdApiService hoặc helper tương thích từ Core/@sdcorejs/utils, tích hợp vào implementation đó. Không tạo thêm HTTP stack song song chỉ để sao chép mẫu.

Resolver phụ thuộc service của đúng entity, ví dụ ProductService/CustomerService hiện hữu trong consumer. Service entity sở hữu cách tải dữ liệu, endpoint, mapping và cache; resolver gọi detail(id) rồi xử lý contract điều hướng. Không inject generic ApiService/SdApiService/HttpClient trực tiếp trong resolver. Các block API bên dưới minh họa typed HTTP và DI; tái sử dụng service entity đã có, không tạo thêm lớp bọc chỉ để khớp tên ví dụ.

## Ownership của services và model

- `modules/<module>/services` chứa service và model/contract dùng chung giữa các feature trong module: base API service, asset service và các contract nghiệp vụ chung thực sự có consumer. Model chung đặt cạnh service liên quan với tên theo trách nhiệm, không gom mọi kiểu vào một `models.ts` lớn.
- `features/<feature>/services` giữ service, DTO, Req/Res, const và enum thuộc entity của feature. Việc feature khác tham chiếu Product không tự chuyển toàn bộ ProductService/model lên module; công bố contract/provider cần thiết qua public entry của owner.
- Dùng public entry của feature cho hợp đồng nghiệp vụ xuyên module. Phần độc lập nghiệp vụ dùng chung xuyên module thuộc library/package. Xem [quyền sở hữu](README.md#quyền-sở-hữu).
- Vị trí thư mục không quyết định DI scope. Ưu tiên `providedIn: 'root'` cho API service không giữ state riêng nếu mọi dependency có ở root. Với nhiều cấu hình, đặt service trong nhánh injector tương ứng. Không dùng `providedIn: 'root'` cho service phụ thuộc configuration nằm ở injector con.

## Convention tên file, class và hàm

- Mặc định đặt file của entity trong `features/<feature>/services/`. Feature nhỏ có thể đặt cặp model và service ngay ở gốc feature. Model và service đặt tên theo entity: `<entity>.model.ts`, `<entity>.service.ts`, ví dụ `product.model.ts` / `product.service.ts`, `customer.model.ts` / `customer.service.ts`. Class/type mang tên entity: ProductService, ProductDto.
- Kiểu bất đồng bộ theo contract service của consumer: `Promise` hoặc `Observable` đều được. Không bắt buộc chuyển đổi chỉ để khớp Blueprint; mẫu HTTP bên dưới dùng `Observable` vì đang minh họa Angular HttpClient. Pipe detail giữ kiểu phù hợp với service và dùng cùng `async` trong template.
- Model request dùng hậu tố Req, response dùng Res: ProductListReq, ProductListRes, ProductSaveReq. DTO entity vẫn là ProductDto; không bắt buộc tạo thêm kiểu Res nếu response chính là DTO hoặc không có body.
- Mặc định gom const, enum, type/interface, DTO và Req/Res liên quan của entity vào cùng file `<entity>.model.ts`. Với feature có ít model, một file là đủ; có thể nhóm các khai báo liên quan trong file để dễ đọc.
- Có thể tách file khi nội dung lớn hoặc một nhóm có trách nhiệm/phạm vi sử dụng riêng rõ ràng. Tách theo nhóm liên quan, không mặc định tạo một file cho mỗi model/const/enum hay thêm các thư mục constants/enums/models riêng.
- Hàm CRUD gồm list(req), detail(id), create(req, intent), update(id, req, version) và delete(idOrIds) khi có. Tham số intent và version áp dụng cho API hỗ trợ chống trùng và kiểm tra xung đột. Khi API kiểm phiên bản lúc xóa, truyền cả phiên bản, ví dụ archive(id, version) trong mẫu bên dưới. Trang detail dùng URL `:id`. HTTP client vẫn gửi GET.
- Hàm tác vụ đặt lowerCamelCase theo nghiệp vụ: approve(reqOrReqs), reject(reqOrReqs). Chỉ thêm tác vụ mà consumer thực sự có.
- delete nhận một ID hoặc mảng ID. Nếu API kiểm phiên bản, mỗi phần tử gồm ID và phiên bản đã xem; approve/reject nhận một Req hoặc mảng Req. Dữ liệu riêng của từng bản ghi nằm trong Req tương ứng, không buộc cả lô dùng chung một payload.

## Helper dùng chung trong module

### src/modules/mdm/utils/resource-url.ts

<!-- example: src/modules/mdm/utils/resource-url.ts -->
```ts
/** Ghép các path segment riêng lẻ vào base URL; không nhận query string. */
export function resourceUrl(baseUrl: string, ...segments: string[]): string {
  const path = segments.map(segment => {
    if (segment.length === 0 || segment === '.' || segment === '..') {
      throw new Error('Resource URL requires non-empty path segments.');
    }
    return encodeURIComponent(segment);
  }).join('/');
  const base = baseUrl.replace(/\/+$/u, '');
  return path ? base + '/' + path : base || '/';
}
```

Mỗi đối số là một segment: resourceUrl(host, 'products', id). Không truyền 'products/' + id thành một segment. Query/paging dùng HttpParams.

Helper có hai consumer thật trong mẫu: BaseApiService và AssetService. Không tạo thêm helper trùng chức năng trong từng feature.

## Base API service

### src/modules/mdm/services/base-api.service.ts

<!-- example: src/modules/mdm/services/base-api.service.ts -->
```ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { PagingReq } from '@sdcorejs/utils/models';
import { MDM_CONFIGURATION } from '../configurations/mdm.configuration';
import { resourceUrl } from '../utils/resource-url';

@Injectable()
export abstract class BaseApiService {
  protected readonly http = inject(HttpClient);
  protected readonly configuration = inject(MDM_CONFIGURATION);

  protected apiUrl(...segments: string[]): string {
    return resourceUrl(this.configuration.apiHost, ...segments);
  }

  /** Wire format của API mẫu: scalar paging + JSON cho filters/orders/fields. */
  protected buildPagingReq<T>(req: PagingReq<T>): HttpParams {
    let params = new HttpParams();
    if (req.pageNumber !== undefined) params = params.set('pageNumber', req.pageNumber);
    if (req.pageSize !== undefined) params = params.set('pageSize', req.pageSize);
    for (const key of ['filters', 'orders', 'fields'] as const) {
      if (req[key] !== undefined) params = params.set(key, JSON.stringify(req[key]));
    }
    return params;
  }
}
```

Base này cung cấp HttpClient/config, URL và một hàm mapping request dùng chung. `buildPagingReq` giữ nguyên `Filter` của Core, nhóm AND/OR, operator, data/dataType, `orders`, `fields` và giá trị `0`/`false`; không mutate request. Không đăng ký abstract base làm provider và không đưa toàn bộ CRUD/workflow vào base. Feature có thể không kế thừa nếu không có nhu cầu.

Tên `buildPagingReq` thống nhất với `#buildPagingReq` trong `portal-crm`, file `src/libs/common/services/base/base.service.ts`. CRM dùng hàm private trả `SdPagingReq` cho POST; mẫu này dùng hàm protected trả `HttpParams` cho GET để entity service kế thừa gọi được. Chỉ thống nhất tên và vai trò chuẩn bị request; chữ ký/transport theo API consumer, DI scope vẫn theo module/feature đã thống nhất.

### Core filters → PagingReq → HTTP request

Contract danh sách chuẩn là `PagingReq<T>` / `PagingRes<T>` từ public entry `@sdcorejs/utils/models`; khai báo `@sdcorejs/utils` là dependency trực tiếp. Không định nghĩa lại paging/filter model ở module hoặc mỗi entity.

Với `sd-table` server, callback `items` đã nhận `PagingReq<T>` ở tham số thứ hai. Truyền request đó vào service, không chỉ lấy keyword từ tham số filter thô:

```ts
items: (_, req) => firstValueFrom(productService.list(req))
```

Với bảng server, Core chuyển điều kiện tìm kiếm, bộ lọc và sắp xếp thành `PagingReq`. Base service chuyển request sang định dạng HTTP của backend. Không viết thêm bộ duyệt/đổi operator của Core trong từng page/service. Nếu đã nhận `PagingReq`, chuyển thẳng cho service. Khi chỉ có `SdTableFilterRequest`, dùng `SdConvertToPagingReq` từ `@sdcorejs/angular/components/table` với metadata đúng phiên bản. Mapping tên field khác BE cần adapter tường minh theo contract entity và kiểm tra cả filter lẫn sort, không suy tên field từ label UI.

Tới Core 22.3.14, bảng dùng `filter.quickSearch`. Từ 22.3.15, Core gộp tìm nhanh và bộ lọc ngoài vào `filter.search` theo [changelog 3.15](https://github.com/sdcorejs/sdcorejs-angular/blob/60b2a5ce1d8a668d4fbd35f4ac5669aa4e68725e/CHANGELOG.md). Blueprint đã kiểm API mới bằng [gói thử 22.3.16](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162). Khi gọi helper, đối chiếu kiểu tham số của bản cài. Tới 22.3.14, helper nhận `columns`, `externalFilters` và `quickSearch`. Từ 22.3.15, helper nhận `columns` và `search` cho phần lọc. Trong [consumer Product](../../validation/angular-consumer/README.md), cấu hình bảng, yêu cầu lọc và trạng thái phục hồi cùng dùng một khóa. Khi mở chi tiết rồi quay lại, khôi phục cả từ khóa `term` và các giá trị `filters` cùng bộ lọc cột, trang và thứ tự sắp xếp.

API mẫu giữ `GET /products`: `pageNumber`/`pageSize` là query scalar, `filters`/`orders`/`fields` là JSON trong từng query parameter do `HttpParams` encode. `pageNumber` bắt đầu từ **0**, không đổi thành `pageIndex`. Đây là lựa chọn transport của consumer kiểm chứng, không phải wire format do `PagingReq` áp đặt. API có endpoint POST search hoặc serializer sẵn có thì gửi `PagingReq` theo contract đó và tái sử dụng client hiện hữu; không tạo stack HTTP thứ hai. Backend phải parse/validate các field/operator được phép, paging và quyền dữ liệu theo API thật.

## Asset service của module

### src/modules/mdm/services/asset.service.ts

<!-- example: src/modules/mdm/services/asset.service.ts -->
```ts
import { inject, Injectable } from '@angular/core';
import { MDM_CONFIGURATION } from '../configurations/mdm.configuration';
import { resourceUrl } from '../utils/resource-url';

@Injectable()
export class AssetService {
  readonly #configuration = inject(MDM_CONFIGURATION);

  url(...segments: string[]): string {
    return resourceUrl(this.#configuration.assetBaseUrl, ...segments);
  }
}
```

AssetService được đăng ký bởi provideMdmConfiguration, không phải root singleton toàn Application. Ví dụ gọi trong module: assets.url('templates', 'import.xlsx') hoặc assets.url('features', 'product', 'templates', 'import.xlsx').

Đây là static resource URL, không thay API ký URL tải file private.

## Model/DTO của feature

File model cũng chứa const và enum của feature khi có nhu cầu. Mẫu dưới đây dùng ít kiểu dữ liệu nên giữ chung một file; chỉ bổ sung các khai báo mà nghiệp vụ thực tế cần.

### src/modules/mdm/features/product/services/product.model.ts

<!-- example: src/modules/mdm/features/product/services/product.model.ts -->
```ts
import type { PagingReq, PagingRes } from '@sdcorejs/utils/models';

export type ProductStatus = 'active' | 'inactive';

export const PRODUCT_STATUS_OPTIONS = [
  { id: 'active', name: 'Đang hoạt động' },
  { id: 'inactive', name: 'Ngừng hoạt động' },
] satisfies Array<{ id: ProductStatus; name: string }>;

export interface ProductDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: ProductStatus;
}

/** PagingReq dùng pageNumber bắt đầu từ 0. */
export type ProductListReq = PagingReq<ProductDto>;
export type ProductListRes = PagingRes<ProductDto>;

export interface ProductDetailDto extends ProductDto {
  readonly version: number;
}

export interface ProductSaveReq {
  readonly code: string;
  readonly name: string;
  readonly status: ProductStatus;
}
```

Mẫu DTO chỉ có các trường cần cho ví dụ. Không suy giới hạn field, quyền hoặc backend endpoint từ đó. Map riêng sang request thay vì gửi lại toàn bộ DTO có id.

## Feature API service

Với [NestJS Product](../../nestjs/product.md), host giữ X-View-Scope của lần nạp quyền và gắn vào request Product. Service gửi `If-Match` khi sửa hoặc xóa mềm một bản ghi. Chỉ hiển thị xóa khi có `MDM_PRODUCT_C_DELETE` và người dùng đã xác nhận. Nếu nhận 412, yêu cầu mở lại để xem thay đổi. Nếu còn hàng, backend trả 409. Backend kiểm quyền mỗi lần ghi.

### src/modules/mdm/features/product/services/product.service.ts

<!-- example: src/modules/mdm/features/product/services/product.service.ts -->
```ts
import { Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { BaseApiService } from '../../../services/base-api.service';
import type {
  ProductDto,
  ProductDetailDto,
  ProductListReq,
  ProductListRes,
  ProductSaveReq,
} from './product.model';

@Injectable()
export class ProductService extends BaseApiService {
  list(req: ProductListReq): Observable<ProductListRes> {
    // The table needs complete rows even when a column requests fewer fields.
    const fields = req.fields && [...new Set([...req.fields, ...(['id', 'code', 'name', 'status'] as const)])];
    return this.http.get<ProductListRes>(this.apiUrl('products'), {
      params: this.buildPagingReq({ ...req, fields }),
    });
  }

  detail(id: string): Observable<ProductDetailDto> {
    return this.http.get<ProductDetailDto>(this.apiUrl('products', id));
  }

  create(req: ProductSaveReq, intent: string): Observable<ProductDto> {
    return this.http.post<ProductDto>(this.apiUrl('products'), req, {
      headers: { 'Idempotency-Key': intent },
    });
  }

  archive(id: string, version: number): Observable<void> {
    return this.http.delete<void>(this.apiUrl('products', id), {
      headers: { 'If-Match': '"' + version + '"' },
    });
  }

  update(id: string, req: ProductSaveReq, version: number): Observable<ProductDto> {
    return this.http.put<ProductDto>(this.apiUrl('products', id), req, {
      headers: { 'If-Match': '"' + version + '"' },
    });
  }
}
```

ProductService không đặt providedIn root; đăng ký ở route feature theo [Routes](routes.md). Service import model từ product.model.ts; class và các type giữ tên nghiệp vụ để dễ nhận diện.

Với bảng cần DTO đầy đủ, `list` bổ sung các trường bắt buộc khi có `fields`, giữ nguyên request gốc. Với lookup chỉ đọc một số trường, dùng DTO riêng. Base mapping tiếp tục giữ nguyên từng trường được truyền vào.

Khi tạo, page cấp một `Idempotency-Key` cho một ý định ghi và giữ nguyên khi thử lại sau timeout. Khóa nằm trong bộ nhớ của form nên chỉ bảo vệ các lần thử lại trong cùng form. API lưu khóa theo tenant, người dùng và thao tác trong cùng giao dịch với bản ghi, trả lại kết quả cũ cho cùng payload và từ chối payload khác bằng 409. Với cập nhật, detail mang phiên bản dương. Gửi `If-Match` với phiên bản lúc mở form. API so sánh và tăng phiên bản nguyên tử. Khi nhận 412, giữ bản nháp và yêu cầu đối chiếu dữ liệu mới. Không tự ghi đè phiên bản mới hơn.

Đặt giới hạn chờ cho request lưu để form không bị khóa mãi. Khi hết thời gian chờ, mất kết nối hoặc nhận 5xx, chưa biết server đã ghi hay chưa. Giữ bản nháp, báo chưa xác nhận được kết quả và để người dùng gửi lại với cùng khóa hoặc cùng phiên bản. Không tự gửi lại. Chỉ báo không lưu được khi nhận 4xx, vì khi đó server đã từ chối. Nếu lần sửa trước thực ra đã được ghi, lần gửi lại nhận 412 và người dùng đối chiếu với phiên bản mới. Cách hiểu này khớp với [bảng mã lỗi của NestJS](../../nestjs/http.md#mã-lỗi-và-cách-phục-hồi).

Khi tạo, 409 có nhiều nguyên nhân. Không suy ra nguyên nhân chỉ từ status 409. Đọc `code` trong thân lỗi theo [bảng mã khi tạo sản phẩm](../../nestjs/product.md#tạo-sửa-và-xóa) rồi hướng dẫn đúng cách phục hồi. `INTENT` mời kiểm tra danh sách, `CODE` mời nhập mã khác rồi lưu lại với cùng khóa, `STALE_VIEW` mời tải lại trang. Khi thiếu `code` hoặc gặp mã lạ, hiện một câu chung nêu cả ba cách. Trong mọi trường hợp, giữ nội dung đã nhập.

Khi sửa, xử lý riêng 409 và 412. 412 báo đã có phiên bản mới nên cần đối chiếu. 409 từ NestJS Product báo phiên đã đổi hoặc mã gửi lên khác mã đã lưu. Khi đó bản ghi có thể chưa có phiên bản nào mới hơn. Không đọc lại bản ghi để đối chiếu khi nhận 409. Giữ bản nháp, mời người dùng sao chép nội dung cần giữ rồi tải lại trang. Mọi nguyên nhân có cùng cách phục hồi nên form không cần đọc `code`. Nếu API của consumer báo lệch phiên bản bằng 409, xử lý theo hợp đồng của API đó.

Khi PUT trả 412, khóa Lưu và giữ bản nháp. Đọc lại bản ghi với phạm vi phiên lúc mở form. Áp dụng cùng cách xử lý cho GET đầu tiên và mỗi lần người dùng bấm thử lại.

- GET thành công với cùng ID và phiên bản cao hơn thì hiển thị bản mới bên cạnh form. Chỉ đổi dữ liệu và phiên bản dùng cho `If-Match` khi người dùng chủ động bỏ nháp và chọn bản mới.
- Nếu mất kết nối, hết thời gian chờ hoặc gặp 5xx, cho phép thử lại GET. Không gửi lại PUT.
- Nếu GET trả 409, dừng thử lại với phiên cũ. Giữ nguyên bản nháp và phiên bản gốc, ẩn nút thử lại và hướng dẫn sao chép nội dung cần giữ rồi tải lại trang. Không tự đổi phạm vi phiên. Sau khi tải lại, người dùng kiểm tra dữ liệu trong phiên hợp lệ, nhập lại phần muốn giữ rồi bấm Lưu.

Service trả lỗi HTTP cho consumer/interceptor xử lý, không đổi lỗi thành mảng rỗng hoặc success giả. Với detail/update có ID, resolver hoặc cơ chế tương đương gọi service của entity để tải dữ liệu trước activation và chuyển lỗi theo [Routes](routes.md). Page nhận entity đã tải, không gọi lại cùng API khi khởi tạo. Loading điều hướng thuộc Application/route; loading tác vụ, dirty state, notification và điều hướng sau lưu thuộc page/drawer theo UI patterns.

ProductService nhận nguyên `PagingReq<ProductDto>` từ Core hoặc caller khác; không phụ thuộc component table và không làm mất điều kiện filter/sort khi gửi request.

## Delete, approve và reject cho một hoặc nhiều bản ghi

Đây là mã giả bổ sung vào service entity, chưa nằm trong các block HTTP được kiểm chứng ở trên. Model đặt trong product.model.ts, các hàm service đặt trong product.service.ts. ID kiểu string, các field note/reason và response void chỉ là minh họa; contract của consumer quyết định kiểu ID, dữ liệu tác vụ và kết quả thực tế.

```ts
// product.model.ts
export interface ProductApproveReq {
  id: string;
  note?: string;
}

export interface ProductRejectReq {
  id: string;
  reason: string;
}

// Chữ ký các hàm trong ProductService ở product.service.ts.
delete(ids: string | string[]): Observable<void>;
approve(req: ProductApproveReq | ProductApproveReq[]): Observable<void>;
reject(req: ProductRejectReq | ProductRejectReq[]): Observable<void>;
```

```ts
productService.delete('product-1');
productService.delete(['product-1', 'product-2']);

productService.approve({ id: 'product-1', note: 'Đã kiểm tra' });
productService.approve([{ id: 'product-1' }, { id: 'product-2' }]);

productService.reject({ id: 'product-1', reason: 'Thiếu thông tin' });
productService.reject([
  { id: 'product-1', reason: 'Thiếu thông tin' },
  { id: 'product-2', reason: 'Cần điều chỉnh' },
]);
```

Các lời gọi trên chỉ minh họa tham số; caller phải subscribe hoặc chuyển Observable sang Promise theo cơ chế đang dùng để thực thi request.

- Service chuẩn hóa đầu vào đơn thành mảng nội bộ, chặn mảng rỗng trước khi gửi và giữ dữ liệu của từng phần tử; không sửa mảng/object của caller.
- Cách gửi bulk, HTTP method, endpoint và payload phụ thuộc API consumer. Chữ ký nhận mảng không tự bảo đảm backend có transaction cho cả lô. Nếu API chỉ hỗ trợ từng bản ghi, cần định nghĩa rõ cách xử lý và báo kết quả khi một phần thất bại.
- Response có payload dùng tên theo tác vụ như ProductDeleteRes, ProductApproveRes, ProductRejectRes. Giữ kiểu kết quả ổn định giữa lời gọi đơn và mảng theo contract đã chọn; không tự đổi kiểu theo số phần tử. Chỉ trả void khi API không có payload và không có kết quả từng bản ghi cần chuyển cho caller.
- Với kết quả thành công/thất bại từng phần, Res phải giữ đủ kết quả theo ID của API để caller xử lý. Không báo thành công toàn bộ khi còn bản ghi thất bại.
- Với consumer dùng Core, UI dùng chuỗi quyền riêng cho từng tác vụ, ví dụ 'MDM_PRODUCT_C_DELETE', 'MDM_PRODUCT_C_APPROVE', 'MDM_PRODUCT_C_REJECT'. Backend kiểm tra quyền và trạng thái nghiệp vụ của từng bản ghi; service không tự gộp approve/reject thành update chung.

## Nghiệm thu

- Hai module instance với cấu hình khác nhau không dùng nhầm API/asset URL.
- Root injector không được vô tình chứa feature service.
- ID chứa ký tự đặc biệt được encode đúng một segment.
- Query được truyền qua HttpParams; `PagingReq` giữ nhóm filter lồng nhau, sort, fields, `0`/`false` và không mutate input; body mutation giữ đúng SaveReq.
- Tìm riêng theo mã và tên, kết hợp lọc cột, sắp xếp và đổi trang gửi đúng request. Back từ chi tiết giữ truy vấn và focus ở dòng vừa mở. Xóa tìm kiếm trả lại danh sách và tên hai nút phân trang. Kiểm tra backend thật riêng với fixture HTTP.
- Lỗi HTTP được giữ để consumer xử lý.
- Khi lưu mà hết thời gian chờ, mất kết nối hoặc nhận 5xx, form giữ bản nháp, báo chưa xác nhận và không tự gửi lại. Lần gửi lại dùng cùng khóa hoặc cùng phiên bản. Với 4xx, form báo không lưu được.
- Khi tạo nhận 409, form hướng dẫn theo `code`, dùng câu chung khi thiếu hoặc lạ `code` và giữ nội dung đã nhập.
- Khi sửa nhận 412, form mời đối chiếu với phiên bản mới. Khi sửa nhận 409, form mời tải lại trang, không đọc lại bản ghi và giữ nội dung đã nhập.
- Sau 412, lỗi mạng hoặc 5xx chỉ cho thử lại GET. Nếu GET đầu hoặc GET thử lại nhận 409, form giữ nháp, khóa Lưu, ẩn nút thử lại và hướng dẫn sao chép rồi tải lại trang.
