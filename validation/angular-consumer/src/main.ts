import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, HttpClient, withInterceptors } from '@angular/common/http';
import { map } from 'rxjs';
import { inject, provideAppInitializer } from '@angular/core';
import { provideRouter, Router, withComponentInputBinding, withNavigationErrorHandler, withRouterConfig } from '@angular/router';
import { SD_PERMISSION_CONFIGURATION, type ISdPermissionConfiguration } from '@sdcorejs/angular/modules/permission';
import { I18nService } from '@sdcorejs/angular/i18n';
import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { redirectNavigationError } from './app/navigation-error';

// This host reloads on auth-change. Keep the original scope for this mount.
let viewScope: string | null = null;

bootstrapApplication(AppComponent, {
  providers: [
    // Core 22.3.1 has a synchronous catalog. With lazy catalogs, wait before creating the first table.
    provideAppInitializer(() => {
      const i18n = inject(I18nService);
      if ('initialize' in i18n && typeof i18n.initialize === 'function') return i18n.initialize();
    }),
    provideHttpClient(withInterceptors([(req, next) => {
      if (!viewScope || !/^\/api\/(alpha|beta)\/products(?:\/|$)/.test(req.url)) return next(req);
      return next(req.clone({ setHeaders: { 'X-View-Scope': viewScope } }));
    }])),
    provideRouter(appRoutes, withComponentInputBinding(), withNavigationErrorHandler(redirectNavigationError),
      // Restore the history index when the dirty guard cancels browser Back/Forward.
      withRouterConfig({ canceledNavigationResolution: 'computed' })),
    {
      provide: SD_PERMISSION_CONFIGURATION,
      useFactory: (): ISdPermissionConfiguration => {
        const http = inject(HttpClient);
        const router = inject(Router);
        return {
          loadPermissions: () => http.get<string[]>('/api/permissions', { observe: 'response' }).pipe(
            map(response => {
              viewScope = response.headers.get('X-View-Scope');
              return response.body ?? [];
            }),
          ),
          onForbiden: () => { void router.navigateByUrl('/error/forbidden'); },
        };
      },
    },
  ],
}).catch((error: unknown) => console.error(error));
