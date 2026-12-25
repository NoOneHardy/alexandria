import {Component, computed, input, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'

const SHORTENED_MAX_LENGTH = 260
// A text only a little over the length is shown whole: "Show all" must be
// worth pressing.
const WHOLE_TEXT_FACTOR = 1.25

/** A text that may be very long, such as an answer: shortened, with "Show all". */
@Component({
  selector: 'alx-long-text',
  imports: [MatButton],
  templateUrl: './long-text.component.html',
  styleUrl: './long-text.component.scss'
})
export class LongTextComponent {
  readonly text = input.required<string>()
  protected readonly shownWhole = signal(false)
  protected readonly isLong = computed(
    () => this.text().length > SHORTENED_MAX_LENGTH * WHOLE_TEXT_FACTOR
  )
  protected readonly shownText = computed(() => {
    const text = this.text()
    if (!this.isLong() || this.shownWhole()) return text
    const lastSpace = text.lastIndexOf(' ', SHORTENED_MAX_LENGTH)
    return `${text.slice(0, lastSpace === -1 ? SHORTENED_MAX_LENGTH : lastSpace)} …`
  })
}
