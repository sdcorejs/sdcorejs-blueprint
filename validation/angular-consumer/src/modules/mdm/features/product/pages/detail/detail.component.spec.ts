import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SD_PERMISSION_CONFIGURATION } from '@sdcorejs/angular/modules/permission';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideMdmConfiguration } from '../../../../configurations/provide-mdm-configuration';
import { ProductService } from '../../services/product.service';
import { DetailComponent } from './detail.component';

it('renders preloaded identity and Core fields with OnPush input updates', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ProductService,
    provideMdmConfiguration({ apiHost: '/api/test', assetBaseUrl: '/assets/test' }),
    { provide: SD_PERMISSION_CONFIGURATION, useValue: { loadPermissions: () => [] } },
  ] });
  const fixture = TestBed.createComponent(DetailComponent);
  fixture.componentRef.setInput('entity', { id: 'one', version: 1, code: 'P1', name: 'First', status: 'active' });
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('Chi tiết sản phẩm #P1');
  fixture.componentRef.setInput('entity', { id: 'two', version: 1, code: 'P2', name: 'Second', status: 'inactive' });
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('Second');
  expect(fixture.nativeElement.textContent).not.toContain('First');
});
