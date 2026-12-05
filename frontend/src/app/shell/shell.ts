import {Component, inject} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {MatToolbar} from '@angular/material/toolbar'
import {Router, RouterOutlet} from '@angular/router'
import {Session} from '../auth/session'

@Component({
  selector: 'alx-shell',
  imports: [MatButton, MatToolbar, RouterOutlet],
  templateUrl: './shell.html',
  styles: `
    mat-toolbar {
      gap: 1rem;
    }
    h1 {
      flex: 1;
    }
  `,
})
export class Shell {
  private readonly session = inject(Session)
  private readonly router = inject(Router)
  protected readonly account = this.session.account

  protected async logout(): Promise<void> {
    await this.session.logout()
    await this.router.navigateByUrl('/login')
  }
}
