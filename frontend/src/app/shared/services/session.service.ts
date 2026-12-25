import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {DOCUMENT, Injectable, inject, signal} from '@angular/core'
import {type Account, accountSchema} from '@alexandria/common/account-schema'
import {firstValueFrom} from 'rxjs'
import {DraftService} from './draft.service'

const LOGGED_IN_STORAGE_KEY = 'alexandria-logged-in'

@Injectable({providedIn: 'root'})
export class SessionService {
  private readonly http = inject(HttpClient)
  private readonly drafts = inject(DraftService)
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage
  private readonly current = signal<Account | null>(null)
  readonly account = this.current.asReadonly()

  async load(): Promise<Account | null> {
    const known = this.current()
    if (known !== null) return known
    try {
      const account = accountSchema.parse(
        await firstValueFrom(this.http.get('/api/me'))
      )
      this.current.set(account)
      this.storage?.setItem(LOGGED_IN_STORAGE_KEY, 'true')
      return account
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        return null
      }
      throw error
    }
  }

  async logOut(): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/logout', null))
    this.current.set(null)
    this.storage?.removeItem(LOGGED_IN_STORAGE_KEY)
    this.drafts.discardAll()
  }

  // The server no longer knows the session. The mark that this browser was
  // logged in stays, so that the login page can say why the person is there.
  end(): void {
    this.current.set(null)
  }

  // Whether this browser was logged in and nobody pressed "Log out" since: the
  // session ran out or was ended elsewhere.
  endedWithoutLogOut(): boolean {
    return (
      this.current() === null &&
      this.storage?.getItem(LOGGED_IN_STORAGE_KEY) === 'true'
    )
  }
}
