import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import { SdUnsavedChangesService, sdUnsavedChangesGuard } from '@sdcorejs/angular/services/unsaved-changes';
import { OrderPageComponent, REGISTER_ORDER } from './order-page.component';

export const salesRoutes: Routes = [{
  path: 'order',
  component: OrderPageComponent,
  canDeactivate: [sdUnsavedChangesGuard],
  providers: [{
    provide: REGISTER_ORDER,
    useFactory: () => {
      const registry = inject(SdUnsavedChangesService);
      return (isDirty: () => boolean) => {
        const registration = registry.register({ id: 'sales-order', isDirty, discard: () => true });
        return () => registration.destroy();
      };
    },
  }],
}];
