import {Component, computed, input} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'

@Component({
  selector: 'alx-login',
  imports: [MatButton, PageFocusDirective],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  // Bound from the query string by withComponentInputBinding.
  readonly returnTo = input<string>()
  protected readonly loginUrl = computed(
    () =>
      `/api/auth/login?returnTo=${encodeURIComponent(this.returnTo() ?? '/')}`
  )
}
