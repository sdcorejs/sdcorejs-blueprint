import { ChangeDetectionStrategy, Component, computed, input, inject, signal, DestroyRef } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ProductService } from '../../services/product.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SdPageComponent } from '@sdcorejs/angular/modules/layout';
import { MatButtonModule } from '@angular/material/button';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdSection, SdSectionItem } from '@sdcorejs/angular/components/section';
import { SdView } from '@sdcorejs/angular/components/view';
import { SdPermissionDirective } from '@sdcorejs/angular/modules/permission';
import type { ProductDetailDto } from '../../services/product.model';

@Component({
  selector: 'detail', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdPageComponent, MatButtonModule, SdButton, SdSection, SdSectionItem, SdView, SdPermissionDirective],
  template: `
    <sd-page [title]="title()">
      <div headerLeft class="d-flex align-items-center gap-8">
        <a [routerLink]="['..']" queryParamsHandling="preserve">Quay lại</a>
        <span class="T20M">{{ title() }}</span>
      </div>
      <div headerRight><a *sdPermission="'MDM_PRODUCT_C_UPDATE'" mat-flat-button color="primary" [routerLink]="['update']">Cập nhật</a></div>
      <div class="p-16">
        <sd-section title="Thông tin chung"><div class="d-flex flex-column gap-16 p-16">
          <sd-view label="Tên sản phẩm" [display]="entity().name" />
          <sd-section-item label="Trạng thái"><sd-view [display]="entity().status" /></sd-section-item>
        </div></sd-section>
        <div *sdPermission="'MDM_PRODUCT_C_DELETE'">
          <sd-button title="Xóa sản phẩm" [loading]="pending()" [disabled]="pending() || archived()" (click)="archive()" />
          @if (message()) { <p role="alert">{{ message() }}</p> }
        </div>
      </div>
    </sd-page>
  `,
})
export class DetailComponent {
  readonly entity = input.required<ProductDetailDto>();
  readonly #service = inject(ProductService);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  readonly #destroy = inject(DestroyRef);
  protected readonly pending = signal(false);
  protected readonly archived = signal(false);
  protected readonly message = signal('');

  protected async archive() {
    const item = this.entity();
    if (this.pending() || this.archived() || !confirm('Xóa sản phẩm ' + item.code + '?')) return;
    this.pending.set(true);
    this.message.set('');
    try {
      await firstValueFrom(this.#service.archive(item.id, item.version).pipe(timeout(10_000)));
      if (this.#destroy.destroyed || this.entity() !== item) return;
      this.archived.set(true);
      this.message.set('Đã xóa sản phẩm.');
      await this.#router.navigate(['..'], { relativeTo: this.#route }).catch(() => false);
    } catch (error) {
      if (this.#destroy.destroyed || this.entity() !== item) return;
      this.message.set(error instanceof HttpErrorResponse && error.status === 412
        ? 'Sản phẩm đã thay đổi. Mở lại để đối chiếu.'
        : 'Chưa xác nhận xóa. Kiểm tra phiên, quyền và tồn kho.');
    } finally { this.pending.set(false); }
  }

  protected readonly title = computed(() => 'Chi tiết sản phẩm #' + this.entity().code);
}
