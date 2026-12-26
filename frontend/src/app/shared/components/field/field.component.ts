import {booleanAttribute, Component, computed, input} from '@angular/core'
import type {FieldTree} from '@angular/forms/signals'

const COUNT_SHOWN_ABOVE = 0.7

let lastFieldNumber = 0

/**
 * The label above a control and, below it, the hint or the error and the
 * count. The control inside carries `alxFieldControl`, which tells a screen
 * reader about all of them. What carries `alxFieldNoteAction` follows the hint
 * or the error on its line.
 */
@Component({
  selector: 'alx-field',
  templateUrl: './field.component.html',
  styleUrl: './field.component.scss'
})
export class FieldComponent<T> {
  readonly label = input.required<string>()
  readonly field = input.required<FieldTree<T>>()
  /** Leaves the label to screen readers, where the place says what to fill in. */
  readonly labelHidden = input(false, {transform: booleanAttribute})
  readonly hint = input('')
  /** The most characters that can be saved. Without it there is no count. */
  readonly limit = input<number>()
  readonly controlId = `alx-field-${String(++lastFieldNumber)}`
  protected readonly noteId = `${this.controlId}-note`
  readonly invalid = computed(() => {
    const state = this.field()()
    return state.touched() && state.invalid()
  })
  protected readonly errors = computed(() =>
    this.invalid() ? this.field()().errors() : []
  )
  protected readonly length = computed(() => {
    const value: unknown = this.field()().value()
    return typeof value === 'string' ? value.trim().length : 0
  })
  protected readonly countShown = computed(() => {
    const limit = this.limit()
    return limit !== undefined && this.length() > limit * COUNT_SHOWN_ABOVE
  })
  protected readonly tooLong = computed(
    () => this.length() > (this.limit() ?? Infinity)
  )
  private readonly noteShown = computed(
    () => this.hint() !== '' || this.invalid() || this.countShown()
  )
  readonly describedBy = computed(() => (this.noteShown() ? this.noteId : null))
}
