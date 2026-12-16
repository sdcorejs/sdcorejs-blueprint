import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, HttpClient, withInterceptors } from '@angular/common/http';
import { map } from 'rxjs';
import { inject } from '@angular/core';
import { provideRouter, Router, withComponentInputBinding, withNavigationErrorHandler, withRouterConfig } from '@angular/router';
import { SD_PERMISSION_CONFIGURATION, type ISdPermissionConfiguration } from '@sdcorejs/angular/modules/permission';
import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { redirectNavigationError } from './app/navigation-error';

// This host reloads on auth-change. Keep the original scope for this mount.
let viewScope: string | null = null;

bootstrapApplication(AppComponent, {
  providers: [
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
