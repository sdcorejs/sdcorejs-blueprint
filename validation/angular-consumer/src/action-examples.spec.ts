import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { SdButton, SdButtonItem } from '@sdcorejs/angular/components/button';
import { SdSideDrawer } from '@sdcorejs/angular/components/side-drawer';
import { SdPageComponent } from '@sdcorejs/angular/modules/layout';
import { SD_PERMISSION_CONFIGURATION, SdPermissionDirective, SdPermissionService } from '@sdcorejs/angular/modules/permission';
import { By } from '@angular/platform-browser';
import { page } from 'vitest/browser';

// Display every action at once to exercise the widest permitted combination.
@Component({
  imports: [RouterLink, MatButtonModule, SdPageComponent, SdButton, SdButtonItem, SdSideDrawer, SdPermissionDirective],
  templateUrl: './action-examples.html',
})
class ActionExamples {
  canReject = () => true;
  canApprove = () => true;
  canUpdate = () => true;
  pending = () => false;
  onApprove() {}
  onReject() {}
  onUpdate() {}
  onPrint() {}
  onArchive() {}
  onExport() {}
}

beforeEach(async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([]), provideHttpClient(),
    { provide: SD_PERMISSION_CONFIGURATION, useValue: { loadPermissions: () => [
      'MDM_PRODUCT_C_MENU', 'MDM_PRODUCT_C_PRINT', 'MDM_PRODUCT_C_DELETE',
      'MDM_PRODUCT_C_EXPORT', 'MDM_PRODUCT_C_UPDATE',
      'CRM_ORDER_C_REJECT', 'CRM_ORDER_C_APPROVE', 'CRM_ORDER_C_UPDATE',
    ] } },
  ] });
  await TestBed.inject(SdPermissionService).loadPermissions();
});

for (const width of [320, 1280]) {
  for (const slot of ['headerRight', 'sdFooterRight']) {
    it(`keeps the primary ${slot} action visible and rightmost at ${width}px`, async () => {
      await page.viewport(width, 720);
      const fixture = TestBed.createComponent(ActionExamples);
      await fixture.whenStable();
      if (slot === 'sdFooterRight') {
        const drawer: SdSideDrawer = fixture.debugElement.query(By.directive(SdSideDrawer)).componentInstance;
        drawer.open();
        await fixture.whenStable();
      }
      await document.fonts.ready;
      await expect.poll(() => {
        const group = document.querySelector<HTMLElement>(`[${slot}]`);
        const actions = Array.from(group?.querySelectorAll('a,button') ?? []);
        const last = actions.at(-1);
        if (actions.length !== 3 || !last?.textContent?.includes('Cập nhật')) return false;
        const rect = last.getBoundingClientRect();
        return rect.width > 0 && rect.right <= width && rect.bottom <= innerHeight &&
          Math.abs(rect.right - group!.getBoundingClientRect().right) < 1;
      }).toBe(true);
    });
  }
}
