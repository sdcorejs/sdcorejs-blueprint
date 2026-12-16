import { inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import type { ResolveFn } from '@angular/router';
import { map, timeout } from 'rxjs';
import { ProductService } from './services/product.service';
import type { ProductDetailDto } from './services/product.model';

/** Observable cancellation follows Router navigation; the host owns error destinations. */
export const entityResolver: ResolveFn<ProductDetailDto> = route => {
  const id = route.paramMap.get('id');
  if (!id?.trim()) throw new HttpErrorResponse({ status: 404 });
  return inject(ProductService).detail(id).pipe(
    timeout(10_000),
    map(entity => {
      if (!entity || entity.id !== id) throw new HttpErrorResponse({ status: 404 });
      if (!Number.isSafeInteger(entity.version) || entity.version < 1) throw new HttpErrorResponse({ status: 502 });
      return entity;
    }),
  );
};
