import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, inject, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { SdTable, SdTableCellDefDirective, type SdTableOption } from '@sdcorejs/angular/components/table';
import { SdPageComponent } from '@sdcorejs/angular/modules/layout';
import { SdPermissionDirective, SdPermissionService } from '@sdcorejs/angular/modules/permission';
import { searchKey } from '../../services/table-search-key';
import { ProductListState } from '../../services/product-list.state';
import { ProductService } from '../../services/product.service';
import type { ProductDto } from '../../services/product.model';
import { AssetService } from '../../../../services/asset.service';

@Component({
  selector: 'list', templateUrl: './list.component.html', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdPageComponent, MatButtonModule, SdTable, SdTableCellDefDirective, SdPermissionDirective],
})
export class ListComponent {
  readonly #service = inject(ProductService);
  // The route guard has loaded permissions; the sdPermission directive has no else template.
  protected readonly canOpenDetail = inject(SdPermissionService).hasPermission('MDM_PRODUCT_C_DETAIL');
  protected readonly assetUrl = inject(AssetService).url('documents', 'consumer.txt');
  readonly #state = inject(ProductListState);
  protected readonly table = viewChild.required<SdTable<ProductDto>>(SdTable);

  protected readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('rowLink');
  protected remember(id: string) { this.#state.anchor = id; }

  constructor() {
    const snapshot = this.#state.query;
    if (!snapshot) return;
    const anchor = this.#state.anchor;
    if (anchor) afterRenderEffect(() => {
      if (this.#state.anchor !== anchor) return;
      const link = this.links().find(item => item.nativeElement.dataset['id'] === anchor);
      if (link) {
        this.#state.anchor = undefined;
        link.nativeElement.focus({ preventScroll: true });
        link.nativeElement.scrollIntoView({ block: 'nearest' });
      }
    });
    let restored = false;
    afterRenderEffect(() => {
      if (restored) return;
      const table = this.table();
      const pager = table.paginator();
      const sort = table.sort();
      if (!table.configuration() || !table.filterRegister || !pager || !sort) return;
      restored = true;
      table.filterRegister.value.set({
        columnOperator: snapshot.columnOperator, columnFilter: snapshot.rawColumnFilter,
        [searchKey]: snapshot[searchKey], notReload: true,
      });
      pager.pageSize = snapshot.pageSize;
      pager.pageIndex = snapshot.pageNumber;
      if (snapshot.orderBy && snapshot.orderDirection) {
        sort.active = snapshot.orderBy;
        sort.direction = snapshot.orderDirection === 'ASC' ? 'asc' : 'desc';
      }
      void table.reload(true);
    });
  }
  protected readonly tableOption: SdTableOption<ProductDto> = {
    type: 'server',
    items: (filter, req) => {
      const { rawColumnFilter, columnOperator, pageNumber, pageSize, orderBy, orderDirection } = filter;
      this.#state.query = structuredClone({
        rawColumnFilter, columnOperator, [searchKey]: filter[searchKey], pageNumber, pageSize, orderBy, orderDirection,
      });
      return firstValueFrom(this.#service.list(req));
    },
    sort: { enable: true },
    filter: { [searchKey]: { containFields: ['code', 'name'], placeholder: 'Tìm theo mã hoặc tên sản phẩm' } },
    columns: [
      { field: 'code', title: 'Mã sản phẩm', type: 'string', width: '180px', sortable: true },
      { field: 'name', title: 'Tên sản phẩm', type: 'string', minWidth: '240px', sortable: true },
      { field: 'status', title: 'Trạng thái', type: 'string', width: '180px', sortable: true },
    ],
  };
}
