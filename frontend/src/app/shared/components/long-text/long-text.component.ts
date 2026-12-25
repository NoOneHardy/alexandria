import {Component, computed, input, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {cutAtWord} from './cut-at-word'
import {WHOLE_TEXT_FACTOR} from './whole-text-factor'

const SHORTENED_MAX_LENGTH = 260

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
    return cutAtWord(text, SHORTENED_MAX_LENGTH)
  })
}
