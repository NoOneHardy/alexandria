import {LiveAnnouncer} from '@angular/cdk/a11y'
import {
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {CopyOutcome} from '../../models/copy-outcome'
import {CopyService} from '../../services/copy.service'

const COPY_OUTCOME_SHOWN_MS = 2000
const COPY_OUTCOME_LABELS: Record<CopyOutcome, string> = {
  copied: 'Copied',
  failed: 'Couldn’t copy'
}

@Component({
  selector: 'alx-copy-button',
  imports: [MatButton],
  templateUrl: './copy-button.component.html',
  styleUrl: './copy-button.component.scss'
})
export class CopyButtonComponent {
  readonly text = input.required<string>()
  readonly label = input.required<string>()
  // The one filled button of its screen, or an outlined one beside it.
  readonly appearance = input<'filled' | 'outlined'>('outlined')
  readonly copyAttempted = output<CopyOutcome>()
  private readonly copyService = inject(CopyService)
  private readonly liveAnnouncer = inject(LiveAnnouncer)
  private outcomeTimer: ReturnType<typeof setTimeout> | undefined
  protected readonly outcome = signal<CopyOutcome | null>(null)
  protected readonly outcomeLabels = COPY_OUTCOME_LABELS

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.outcomeTimer)
    })
  }

  protected copy(): void {
    const outcome = this.copyService.copy(this.text())
    this.outcome.set(outcome)
    this.copyAttempted.emit(outcome)
    void this.liveAnnouncer.announce(COPY_OUTCOME_LABELS[outcome])
    clearTimeout(this.outcomeTimer)
    this.outcomeTimer = setTimeout(() => {
      this.outcome.set(null)
    }, COPY_OUTCOME_SHOWN_MS)
  }
}
