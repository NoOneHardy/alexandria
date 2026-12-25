import {LiveAnnouncer} from '@angular/cdk/a11y'
import {Component, DestroyRef, inject, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import type {RefusedLogin} from '@alexandria/common/refused-login-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import type {CopyOutcome} from '../../../shared/models/copy-outcome'
import {CopyService} from '../../../shared/services/copy.service'
import {RefusedLoginService} from '../../services/refused-login.service'
import {OutsideAppComponent} from '../outside-app/outside-app.component'

const COPY_OUTCOME_SHOWN_MS = 2000
const COPY_OUTCOME_LABELS: Record<CopyOutcome, string> = {
  copied: 'Copied',
  failed: 'Couldn’t copy'
}

@Component({
  selector: 'alx-not-allowed',
  imports: [MatButton, OutsideAppComponent, PageFocusDirective, RouterLink],
  templateUrl: './not-allowed.component.html',
  styleUrl: './not-allowed.component.scss'
})
export class NotAllowedComponent {
  private readonly copyService = inject(CopyService)
  private readonly liveAnnouncer = inject(LiveAnnouncer)
  private readonly refusedLogins = inject(RefusedLoginService)
  private copyOutcomeTimer: ReturnType<typeof setTimeout> | undefined
  // Undefined until the server answered. It comes from the login itself, never
  // from the address, which anyone could write.
  protected readonly refusedLogin = signal<RefusedLogin | null | undefined>(
    undefined
  )
  protected readonly copyOutcome = signal<CopyOutcome | null>(null)
  protected readonly copyOutcomeLabels = COPY_OUTCOME_LABELS

  constructor() {
    void this.loadRefusedLogin()
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.copyOutcomeTimer)
    })
  }

  protected copyId(githubId: string): void {
    const outcome = this.copyService.copy(githubId)
    this.copyOutcome.set(outcome)
    void this.liveAnnouncer.announce(COPY_OUTCOME_LABELS[outcome])
    clearTimeout(this.copyOutcomeTimer)
    this.copyOutcomeTimer = setTimeout(() => {
      this.copyOutcome.set(null)
    }, COPY_OUTCOME_SHOWN_MS)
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
