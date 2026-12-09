import {Component, inject} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {MatToolbar} from '@angular/material/toolbar'
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router'
import {SessionService} from '../../services/session.service'

@Component({
  selector: 'alx-shell',
  imports: [MatButton, MatToolbar, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent {
  private readonly session = inject(SessionService)
  private readonly router = inject(Router)
  protected readonly account = this.session.account

  protected async logOut(): Promise<void> {
    await this.session.logOut()
    await this.router.navigateByUrl('/login')
  }
}
