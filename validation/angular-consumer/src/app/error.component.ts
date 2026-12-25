import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SdPageComponent } from '@sdcorejs/angular/modules/layout';

@Component({
  selector: 'consumer-error', imports: [SdPageComponent, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<sd-page title="Không thể mở trang"><div class="p-16"><p role="alert">{{ kind() }}</p><a routerLink="/">Về trang đầu</a></div></sd-page>`,
})
export class ErrorComponent { readonly kind = input.required<string>(); }
