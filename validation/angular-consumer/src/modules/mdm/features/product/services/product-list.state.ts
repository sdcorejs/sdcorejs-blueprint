import { Injectable } from '@angular/core';
import type { SdTableFilterRequest } from '@sdcorejs/angular/components/table';
import type { ProductDto } from './product.model';

// Each mount has its own route injector. No row DTO or private query in the URL.
@Injectable()
export class ProductListState {
  anchor?: string;
  query?: Pick<SdTableFilterRequest<ProductDto>,
    'rawColumnFilter' | 'columnOperator' | 'quickSearch' | 'pageNumber' | 'pageSize' | 'orderBy' | 'orderDirection'>;
}
