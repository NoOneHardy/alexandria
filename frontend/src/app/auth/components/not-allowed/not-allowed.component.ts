import {Component, inject, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import type {RefusedLogin} from '@alexandria/common/refused-login-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {RefusedLoginService} from '../../services/refused-login.service'
import {CopyButtonComponent} from '../../../shared/components/copy-button/copy-button.component'
import {OutsideAppComponent} from '../outside-app/outside-app.component'

@Component({
  selector: 'alx-not-allowed',
  imports: [
    CopyButtonComponent,
    MatButton,
    OutsideAppComponent,
    PageFocusDirective,
    RouterLink
  ],
  templateUrl: './not-allowed.component.html',
  styleUrl: './not-allowed.component.scss'
})
export class NotAllowedComponent {
  private readonly refusedLogins = inject(RefusedLoginService)
  // Undefined until the server answered. It comes from the login itself, never
  // from the address, which anyone could write.
  protected readonly refusedLogin = signal<RefusedLogin | null | undefined>(
    undefined
  )

  constructor() {
    void this.loadRefusedLogin()
  }

  private async loadRefusedLogin(): Promise<void> {
    try {
      this.refusedLogin.set(await this.refusedLogins.load())
    } catch {
      // The page still says what happened and leads back, only without the ID.
      this.refusedLogin.set(null)
    }
  }
}
