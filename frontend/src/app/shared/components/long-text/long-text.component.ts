import {Component, computed, input, signal} from '@angular/core'
import {cutAtWord} from './cut-at-word'

const SHORTENED_LENGTH = 260
// A text only a little over the length is shown whole: "Show all" must be
// worth pressing.
const WHOLE_TEXT_FACTOR = 1.25

/** A text that may be very long, such as an answer: shortened, with "Show all". */
@Component({
  selector: 'alx-long-text',
  templateUrl: './long-text.component.html',
  styleUrl: './long-text.component.scss'
})
export class LongTextComponent {
  readonly text = input.required<string>()
  /** About how many characters are shown of a longer text. */
  readonly shortenedLength = input(SHORTENED_LENGTH)
  protected readonly shownWhole = signal(false)
  protected readonly isLong = computed(
    () => this.text().length > this.shortenedLength() * WHOLE_TEXT_FACTOR
  )
  protected readonly shownText = computed(() => {
    const text = this.text()
    if (!this.isLong() || this.shownWhole()) return text
    return cutAtWord(text, this.shortenedLength())
  })
}
