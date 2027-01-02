# NG-ZORRO

Host cấp items và RouterLink. Mảng items là dữ liệu của trang hiện tại, statusText là nhãn đã dịch.

## Desktop

<!-- example: examples/product-list/ng-zorro/desktop.html -->
~~~html
<nz-table #list [nzData]="items" [nzFrontPagination]="false"
  [nzShowPagination]="false">
  <thead>
    <tr><th>Mã</th><th>Tên</th><th>Trạng thái</th></tr>
  </thead>
  <tbody>
    @for (item of list.data; track item.id) {
      <tr>
        <td><a [routerLink]="['/products', item.id]">{{ item.code }}</a></td>
        <td>{{ item.name }}</td>
        <td>{{ item.statusText }}</td>
      </tr>
    }
  </tbody>
</nz-table>
~~~

## Mobile

<!-- example: examples/product-list/ng-zorro/mobile.html -->
~~~html
<ul>
  @for (item of items; track item.id) {
    <li>
      <a [routerLink]="['/products', item.id]" class="product-link">
        <nz-card>
          <strong>{{ item.name }}</strong>
          <div>{{ item.code }} · {{ item.statusText }}</div>
        </nz-card>
      </a>
    </li>
  }
</ul>
~~~
