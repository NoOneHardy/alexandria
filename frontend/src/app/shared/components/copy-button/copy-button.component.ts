import {LiveAnnouncer} from '@angular/cdk/a11y'
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import type {CopyOutcome} from '../../models/copy-outcome'
import {CopyService} from '../../services/copy.service'
import {IconComponent} from '../icon/icon.component'

const COPY_OUTCOME_SHOWN_MS = 2000
const COPY_OUTCOME_LABELS: Record<CopyOutcome, string> = {
  copied: 'Copied',
  failed: 'Couldn’t copy'
}

@Component({
  selector: 'alx-copy-button',
  imports: [IconComponent],
  templateUrl: './copy-button.component.html',
  styleUrl: './copy-button.component.scss'
})
export class CopyButtonComponent {
  readonly text = input.required<string>()
  readonly label = input.required<string>()
  // The one filled button of its screen, or an outlined one beside it.
  readonly appearance = input<'filled' | 'outlined'>('outlined')
  /** Whether a failure is said around the button instead of on it. */
  readonly failureShownElsewhere = input(false)
  readonly copyAttempted = output<CopyOutcome>()
  private readonly copyService = inject(CopyService)
  private readonly liveAnnouncer = inject(LiveAnnouncer)
  private outcomeTimer: ReturnType<typeof setTimeout> | undefined
  protected readonly outcome = signal<CopyOutcome | null>(null)
  protected readonly outcomeLabels = COPY_OUTCOME_LABELS
  protected readonly saysFailure = computed(
    () => this.outcome() === 'failed' && !this.failureShownElsewhere()
  )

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
