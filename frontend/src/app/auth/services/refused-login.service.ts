import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {
  type RefusedLogin,
  refusedLoginSchema
} from '@alexandria/common/refused-login-schema'
import {firstValueFrom} from 'rxjs'

@Injectable({providedIn: 'root'})
export class RefusedLoginService {
  private readonly http = inject(HttpClient)

  // Who GitHub logged in last in this browser without being let in.
  async load(): Promise<RefusedLogin | null> {
    return refusedLoginSchema
      .nullable()
      .parse(await firstValueFrom(this.http.get('/api/auth/refused-login')))
  }
}
