import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, map, timeout } from 'rxjs';
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdPageComponent } from '@sdcorejs/angular/modules/layout';
import { SdPermissionService } from '@sdcorejs/angular/modules/permission';
import { SdUnsavedChangesService } from '@sdcorejs/angular/services/unsaved-changes';
import { ProductService } from '../../services/product.service';
import type { ProductSaveReq, ProductStatus } from '../../services/product.model';
import { GeneralInformationFormComponent } from '../../components/general-information-form/general-information-form.component';
import { saveErrorMessage } from '../../save-error';

@Component({
  selector: 'create', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPageComponent, SdButton, RouterLink, GeneralInformationFormComponent],
  template: `<sd-page title="Tạo sản phẩm">
    <div headerLeft class="d-flex align-items-center gap-8">@if (!saved()) { <a [routerLink]="['..']">Quay lại</a> }<span class="T20M">Tạo sản phẩm</span></div>
    <div headerRight>@if (!saved()) { <sd-button title="Lưu" type="fill" color="primary" [loading]="saving()" [disabled]="saving()" (click)="save()" /> }</div>
    @if (saved()) {
      <p role="status" class="p-16">Đã lưu sản phẩm.</p>
      @if (canList) { <a [routerLink]="['..']">Về danh sách</a> }
    } @else {
      <div class="p-16"><general-information-form [locked]="saving()" [form]="form" [seed]="seed" />
        @if (error()) { <p role="alert">{{ error() }}</p> }
      </div>
    }
    </sd-page>`,
})
export class CreateComponent {
  readonly #destroyRef = inject(DestroyRef);
  readonly #intent = crypto.randomUUID();
  readonly #permissions = inject(SdPermissionService);
  protected readonly saved = signal(false);
  protected readonly canList = this.#permissions.hasPermission('MDM_PRODUCT_C_LIST');
  readonly #service = inject(ProductService);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  protected readonly seed: ProductSaveReq = { code: '', name: '', status: 'active' };
  // Core controls register themselves via [form] + name. Do not pre-register duplicate controls.
  protected readonly form = new FormGroup<{ code?: FormControl<string>; name?: FormControl<string>; status?: FormControl<ProductStatus> }>({});
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  readonly #value = toSignal(this.form.events.pipe(map(() => this.form.getRawValue())), { initialValue: this.form.getRawValue() });
  readonly #dirty = computed(() => {
    const value = this.#value();
    return this.form.dirty && ((value.code ?? '') !== this.seed.code || (value.name ?? '') !== this.seed.name || value.status !== this.seed.status);
  });
  constructor() {
    const registration = inject(SdUnsavedChangesService).register({
      id: 'product-create', isDirty: this.#dirty,
      discard: () => { this.form.markAsPristine(); return true; },
    });
    this.#destroyRef.onDestroy(() => registration.destroy());
  }
  protected async save(): Promise<void> {
    if (this.saving() || this.saved()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.error.set('Kiểm tra các trường bắt buộc.'); return; }
    this.saving.set(true); this.error.set('');
    try {
      const value = this.form.getRawValue();
      if (!value.code || !value.name || !value.status) return;
      const entity = await firstValueFrom(this.#service.create({ code: value.code, name: value.name, status: value.status }, this.#intent).pipe(timeout(10_000)));
      if (this.#destroyRef.destroyed) return;
      this.form.markAsPristine();
      this.saved.set(true);
      if (this.#permissions.hasPermission('MDM_PRODUCT_C_DETAIL')) {
        // Navigation failure leaves a successful receipt, never a second write.
        await this.#router.navigate(['..', entity.id], { relativeTo: this.#route }).catch(() => false);
      }
    } catch (error) {
      if (this.#destroyRef.destroyed) return;
      this.error.set(error instanceof HttpErrorResponse && error.status === 409
        ? 'Lần tạo trước đã ghi dữ liệu khác. Kiểm tra danh sách trước khi tạo mới.'
        : saveErrorMessage(error));
    } finally { this.saving.set(false); }
  }
}
