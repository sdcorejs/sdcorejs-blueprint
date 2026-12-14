import { provideHttpClient } from '@angular/common/http';
import { createEnvironmentInjector, EnvironmentInjector, Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideMdmConfiguration } from '@modules/mdm';
import { BaseApiService } from '../services/base-api.service';

@Injectable({ providedIn: 'root' })
class CustomerLookup extends BaseApiService {
  readonly url = this.apiUrl('customers');
}

it('shares root MDM configuration across consumers without first opening MDM', () => {
  TestBed.configureTestingModule({ providers: [
    provideHttpClient(),
    provideMdmConfiguration({ apiHost: '/api/mdm', assetBaseUrl: '/assets/mdm' }),
  ] });
  const root = TestBed.inject(EnvironmentInjector);
  const sales = createEnvironmentInjector([], root);
  const crm = createEnvironmentInjector([], root);
  try {
    const lookup = sales.get(CustomerLookup);
    expect(lookup.url).toBe('/api/mdm/customers');
    expect(crm.get(CustomerLookup)).toBe(lookup);
  } finally {
    sales.destroy();
    crm.destroy();
  }
});
