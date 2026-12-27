import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { SD_PERMISSION_CONFIGURATION } from '@sdcorejs/angular/modules/permission';
import { SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, SdUnsavedChangesService } from '@sdcorejs/angular/services/unsaved-changes';
import { GeneralInformationFormComponent } from '../../components/general-information-form/general-information-form.component';
import { ProductService } from '../../services/product.service';
import { UpdateComponent } from './update.component';

for (const retry of [false, true]) {
  it('keeps the dirty guard after a 409 on the ' + (retry ? 'retried' : 'first') + ' comparison', async () => {
    const failure = (status: number) => throwError(() => new HttpErrorResponse({ status }));
    const update = vi.fn(() => failure(412));
    const detail = vi.fn(() => failure(409));
    if (retry) detail.mockReturnValueOnce(failure(503));
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: ProductService, useValue: { update, detail } },
      { provide: SD_PERMISSION_CONFIGURATION, useValue: { loadPermissions: () => [] } },
      { provide: SD_UNSAVED_CHANGES_CONFIRMATION_ADAPTER, useValue: { confirm: () => 'discard' } },
    ] });
    const fixture = TestBed.createComponent(UpdateComponent);
    fixture.componentRef.setInput('entity', { id: '101', version: 1, code: 'TAO', name: 'Táo', status: 'active' });
    await fixture.whenStable();
    const fields = fixture.debugElement.query(By.directive(GeneralInformationFormComponent)).componentInstance as GeneralInformationFormComponent;
    const form = fields.form();
    form.markAsDirty();
    form.patchValue({ name: 'Táo xanh' });
    const button = (label: string) => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'))
      .find(el => el.textContent?.trim() === label);
    button('Lưu')!.click();
    await fixture.whenStable();
    if (retry) {
      button('Thử tải lại phiên bản mới')!.click();
      await fixture.whenStable();
    }
    expect(fixture.nativeElement.textContent).toContain('tải lại trang');
    expect(button('Thử tải lại phiên bản mới')).toBeUndefined();
    expect(form.getRawValue().name).toBe('Táo xanh');
    expect(TestBed.inject(SdUnsavedChangesService).hasChanges()).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);
    expect(detail).toHaveBeenCalledTimes(retry ? 2 : 1);
  });
}
