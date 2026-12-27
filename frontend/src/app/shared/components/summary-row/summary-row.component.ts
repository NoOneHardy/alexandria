import {
  Component,
  type ElementRef,
  input,
  model,
  viewChild
} from '@angular/core'
import {IconComponent} from '../icon/icon.component'

let rowCount = 0

/**
 * One part of a record, such as the Questions of an Idea, as a closed row with
 * a one-line summary. It opens to what is put inside it. The row has no
 * surface of its own: several rows stand on one with the class
 * `alx-summary-rows`.
 */
@Component({
  selector: 'alx-summary-row',
  imports: [IconComponent],
  templateUrl: './summary-row.component.html',
  styleUrl: './summary-row.component.scss',
  host: {'[class.long-title]': 'longTitle()'}
})
export class SummaryRowComponent {
  readonly title = input.required<string>()
  /** What the row holds, in one line; shown while the row is closed. */
  readonly summary = input.required<string>()
  /** For a title that on the phone is wider than the column of the titles. */
  readonly longTitle = input(false)
  /** Whether an Agent changed what the row holds since the last visit. */
  readonly isNew = input(false)
  readonly open = model(false)
  private readonly id = `alx-summary-row-${String(++rowCount)}`
  protected readonly buttonId = `${this.id}-button`
  protected readonly summaryId = `${this.id}-summary`
  protected readonly contentId = `${this.id}-content`
  private readonly button =
    viewChild.required<ElementRef<HTMLButtonElement>>('button')

  /** Leads to the row from elsewhere: into the middle, or to its start when it may be long. */
  focusTitle(block: 'center' | 'start' = 'center'): void {
    const button = this.button().nativeElement
    button.scrollIntoView({block})
    button.focus({preventScroll: true})
  }
}
