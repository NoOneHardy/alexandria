import {
  type HttpEvent,
  HttpErrorResponse,
  type HttpHandlerFn,
  type HttpRequest
} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {Router} from '@angular/router'
import {loginReasonSchema} from '@alexandria/common/login-reason-schema'
import {type Observable, tap} from 'rxjs'
import {SessionService} from './session.service'
import {SHEET_OUTLET} from './sheet-outlet'

const API_PATH = '/api/'
const LOGIN_API_PATH = '/api/auth/'

@Injectable({providedIn: 'root'})
export class ExpiredSessionService {
  private readonly session = inject(SessionService)
  private readonly router = inject(Router)

  // The guard only asks the server when a page loads. A session that runs out
  // while the page stays open shows as a 401 from the API: the person then
  // gets the login page with the reason, and comes back to where they were.
  watchRequest(
    request: HttpRequest<unknown>,
    next: HttpHandlerFn
  ): Observable<HttpEvent<unknown>> {
    return next(request).pipe(
      tap({
        error: (error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            error.status === 401 &&
            request.url.startsWith(API_PATH) &&
            !request.url.startsWith(LOGIN_API_PATH) &&
            this.session.account() !== null
          ) {
            this.session.end()
            // Going to '/login' alone would leave an open sheet over it.
            const login = [
              {outlets: {primary: ['login'], [SHEET_OUTLET]: null}}
            ]
            void this.router.navigate(login, {
              queryParams: {
                returnTo: this.router.url,
                reason: loginReasonSchema.enum.expired
              }
            })
          }
        }
      })
    )
  }
}
