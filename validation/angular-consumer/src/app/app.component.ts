import { ChangeDetectionStrategy, Component, DestroyRef, afterRenderEffect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationStart, NavigationEnd, NavigationCancel, NavigationError, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { SdButton } from '@sdcorejs/angular/components/button';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, SdButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (expired()) {
      <p role="status">Phiên đã thay đổi. <a href="/">Tải lại</a></p>
    } @else {
      <nav aria-label="Consumer mounts" class="d-flex gap-8 p-8 flex-wrap">
        <sd-button title="Home" routerLink="/" />
        <sd-button title="Alpha" routerLink="/alpha/product" />
        <a href="/sales/order">Đơn hàng</a>
        <sd-button title="Beta" routerLink="/beta/product" />
      </nav>
      @if (navigating()) { <div role="status">Đang tải trang</div> }
      <router-outlet />
    }
  `,
})
export class AppComponent {
  protected readonly expired = signal(false);
  constructor() {
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('auth-change') : null;
    const reset = () => this.expired.set(true);
    // Destroy the editor and its unload registration before replacing the document.
    afterRenderEffect(() => {
      if (this.expired()) window.location.replace('/');
    });
    const restore = (event: PageTransitionEvent) => { if (event.persisted) reset(); };
    window.addEventListener('pageshow', restore);
    channel?.addEventListener('message', reset);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('pageshow', restore);
      channel?.close();
    });
  }
  protected readonly navigating = toSignal(inject(Router).events.pipe(
    filter(event => event instanceof NavigationStart || event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError),
    map(event => event instanceof NavigationStart),
  ), { initialValue: false });
}

@Component({ selector: 'consumer-home', changeDetection: ChangeDetectionStrategy.OnPush, template: '<p class="p-16">Blueprint Angular consumer</p>' })
export class HomeComponent {}
