import {provideHttpClient, withInterceptors} from '@angular/common/http'
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection
} from '@angular/core'
import {provideRouter, withComponentInputBinding} from '@angular/router'
import {routes} from './app.routes'
import {ExpiredSessionService} from './shared/services/expired-session.service'
import {PressService} from './shared/services/press.service'
import {ThemeService} from './shared/services/theme.service'

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideAppInitializer(() => {
      inject(ThemeService)
    }),
    provideHttpClient(
      withInterceptors([
        (request, next) =>
          inject(ExpiredSessionService).watchRequest(request, next),
        (request, next) => inject(PressService).holdAnswer(next(request))
      ])
    ),
    provideRouter(routes, withComponentInputBinding())
  ]
}
