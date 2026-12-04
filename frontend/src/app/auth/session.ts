import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import {type Account, accountSchema} from '@alexandria/common/account'
import {firstValueFrom} from 'rxjs'

/** The web session: which Account is logged in, if any. */
@Injectable({providedIn: 'root'})
export class Session {
  private readonly http = inject(HttpClient)
  private readonly current = signal<Account | null>(null)
  readonly account = this.current.asReadonly()

  async load(): Promise<Account | null> {
    const known = this.current()
    if (known !== null) {
      return known
    }
    try {
      const account = accountSchema.parse(
        await firstValueFrom(this.http.get('/api/me')),
      )
      this.current.set(account)
      return account
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        return null
      }
      throw error
    }
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/logout', null))
    this.current.set(null)
  }
}
