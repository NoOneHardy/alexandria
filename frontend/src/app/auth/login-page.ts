import {Component, computed, input} from '@angular/core'
import {MatButton} from '@angular/material/button'

@Component({
  selector: 'alx-login-page',
  imports: [MatButton],
  template: `
    <main>
      <h1>Log in to Alexandria</h1>
      <p>Alexandria is open only to the accounts its owner allows in.</p>
      <a matButton="filled" [href]="loginUrl()">Log in with GitHub</a>
    </main>
  `,
})
export class LoginPage {
  /** The page to come back to after logging in, from the query string. */
  readonly returnTo = input<string>()
  protected readonly loginUrl = computed(
    () =>
      `/api/auth/login?returnTo=${encodeURIComponent(this.returnTo() ?? '/')}`,
  )
}
