import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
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
import { PRODUCT_STATUS_OPTIONS, type ProductDetailDto, type ProductStatus } from '../../services/product.model';
import { GeneralInformationFormComponent } from '../../components/general-information-form/general-information-form.component';
import { updateErrorMessage } from '../../save-error';

@Component({
  selector: 'update', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPageComponent, SdButton, RouterLink, GeneralInformationFormComponent],
  template: `<sd-page [title]="title()">
    <div headerLeft class="d-flex align-items-center gap-8">@if (!saved()) { <a [routerLink]="['..']">Quay lại</a> }<span class="T20M">{{ title() }}</span></div>
    <div headerRight>@if (!saved()) { <sd-button title="Lưu" type="fill" color="primary" [loading]="saving()" [disabled]="saving() || conflict() !== null" (click)="save()" /> }</div>
    @if (saved()) {
      <p role="status" class="p-16">Đã lưu sản phẩm.</p>
      @if (canList) { <a [routerLink]="['../..']">Về danh sách</a> }
    } @else {
      <div class="p-16"><general-information-form [locked]="saving()" [form]="form" [seed]="seed()" [editing]="true" />
        @if (error()) { <p role="alert">{{ error() }}</p> }
        @if (latest(); as current) {
          <p>Phiên bản mới nhất #{{ current.version }} · {{ current.name }} · {{ latestStatus() }}</p>
          <sd-button title="Bỏ bản nháp và dùng phiên bản mới" (click)="seed.set(current)" />
        } @else if (conflict() === 'compare' && !saving()) {
          <sd-button title="Thử tải lại phiên bản mới" (click)="loadLatest()" />
        }
      </div>
    }
    </sd-page>`,
})
export class UpdateComponent {
  readonly entity = input.required<ProductDetailDto>();
  protected readonly seed = linkedSignal(() => this.entity());
  protected readonly conflict = signal<'compare' | 'reload' | null>(null);
  protected readonly latest = signal<ProductDetailDto | null>(null);
  protected readonly latestStatus = computed(() => PRODUCT_STATUS_OPTIONS.find(o => o.id === this.latest()?.status)?.name);
  readonly #destroyRef = inject(DestroyRef);
  readonly #permissions = inject(SdPermissionService);
  protected readonly saved = signal(false);
  protected readonly canList = this.#permissions.hasPermission('MDM_PRODUCT_C_LIST');
  readonly #service = inject(ProductService);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  protected readonly title = computed(() => 'Cập nhật sản phẩm #' + this.seed().code);
  protected readonly form = new FormGroup<{ code?: FormControl<string>; name?: FormControl<string>; status?: FormControl<ProductStatus> }>({});
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  readonly #value = toSignal(this.form.events.pipe(map(() => this.form.getRawValue())), { initialValue: this.form.getRawValue() });
  readonly #dirty = computed(() => {
    const value = this.#value();
    const seed = this.seed();
    return this.form.dirty && (value.code !== seed.code || value.name !== seed.name || value.status !== seed.status);
  });
  constructor() {
    effect(() => {
      const entity = this.seed();
      this.form.reset({ code: entity.code, name: entity.name, status: entity.status });
      this.form.controls.code?.disable();
      this.error.set('');
      this.saved.set(false);
      this.conflict.set(null);
      this.latest.set(null);
    });
    const registration = inject(SdUnsavedChangesService).register({
      id: 'product-update', isDirty: this.#dirty,
      discard: () => { this.form.markAsPristine(); return true; },
    });
    this.#destroyRef.onDestroy(() => registration.destroy());
  }
  protected async loadLatest(): Promise<void> {
    if (this.conflict() !== 'compare') return;
    const seed = this.seed();
    this.saving.set(true);
    this.error.set('Sản phẩm đã thay đổi. Hãy đối chiếu bản nháp với phiên bản mới.');
    try {
      const current = await firstValueFrom(this.#service.detail(seed.id).pipe(timeout(10_000)));
      if (this.#destroyRef.destroyed || this.seed() !== seed) return;
      if (current?.id !== seed.id || !Number.isSafeInteger(current.version) || current.version <= seed.version) {
        throw new Error('Invalid product version');
      }
      this.latest.set(current);
    } catch (error) {
      if (this.#destroyRef.destroyed || this.seed() !== seed) return;
      if (error instanceof HttpErrorResponse && error.status === 409) {
        // A new session needs a new mount. Keep the stale draft locked for copying.
        this.conflict.set('reload');
        this.error.set(updateErrorMessage(error));
      } else this.error.set('Chưa tải được phiên bản mới. Bản nháp vẫn được giữ lại.');
    } finally { this.saving.set(false); }
  }

  protected async save(): Promise<void> {
    if (this.saving() || this.conflict() || this.saved()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.error.set('Kiểm tra các trường bắt buộc.'); return; }
    const seed = this.seed();
    const value = this.form.getRawValue();
    if (!value.name || !value.status) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.#service.update(seed.id, {
        code: seed.code, name: value.name, status: value.status,
      }, seed.version).pipe(timeout(10_000)));
      if (this.#destroyRef.destroyed || this.seed() !== seed) return;
      this.form.markAsPristine();
      this.saved.set(true);
      if (this.#permissions.hasPermission('MDM_PRODUCT_C_DETAIL')) {
        // Navigation failure leaves a successful receipt, never a second write.
        await this.#router.navigate(['..'], { relativeTo: this.#route }).catch(() => false);
      }
    } catch (error) {
      if (this.#destroyRef.destroyed || this.seed() !== seed) return;
      if (error instanceof HttpErrorResponse && error.status === 412) {
        this.conflict.set('compare');
        await this.loadLatest();
      } else this.error.set(updateErrorMessage(error));
    } finally { this.saving.set(false); }
  }
}
