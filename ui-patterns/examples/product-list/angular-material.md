# Angular Material

Host cấp columns gồm code, name, statusText và nhãn trong labels. Host cấp items và RouterLink. Mảng items là dữ liệu của trang hiện tại, statusText là nhãn đã dịch.

## Desktop

<!-- example: examples/product-list/angular-material/desktop.html -->
~~~html
<table mat-table [dataSource]="items">
  @for (column of columns; track column) {
    <ng-container [matColumnDef]="column">
      <th mat-header-cell *matHeaderCellDef>{{ labels[column] }}</th>
      <td mat-cell *matCellDef="let item">
        @if (column === 'code') {
          <a [routerLink]="['/products', item.id]">{{ item.code }}</a>
        } @else {
          {{ item[column] }}
        }
      </td>
    </ng-container>
  }
  <tr mat-header-row *matHeaderRowDef="columns"></tr>
  <tr mat-row *matRowDef="let row; columns: columns"></tr>
</table>
~~~

## Mobile

<!-- example: examples/product-list/angular-material/mobile.html -->
~~~html
<ul>
  @for (item of items; track item.id) {
    <li>
      <a [routerLink]="['/products', item.id]" class="product-link">
        <mat-card>
          <strong>{{ item.name }}</strong>
          <div>{{ item.code }} · {{ item.statusText }}</div>
        </mat-card>
      </a>
    </li>
  }
</ul>
~~~
