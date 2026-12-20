import {provideHttpClient} from '@angular/common/http'
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection
} from '@angular/core'
import {provideRouter, withComponentInputBinding} from '@angular/router'
import {routes} from './app.routes'
import {ThemeService} from './shared/services/theme.service'

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideAppInitializer(() => {
      inject(ThemeService)
    }),
    provideHttpClient(),
    provideRouter(routes, withComponentInputBinding())
  ]
}
