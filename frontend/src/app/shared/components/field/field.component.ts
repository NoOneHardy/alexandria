import {booleanAttribute, Component, computed, input} from '@angular/core'
import type {FieldTree, ValidationError} from '@angular/forms/signals'
import {holdWhilePressed} from '../../services/hold-while-pressed'

const COUNT_SHOWN_ABOVE = 0.7

interface FieldNote {
  invalid: boolean
  errors: ValidationError[]
  hint: string
}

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
  // Pressing a button leaves the field, which may show its error or another
  // hint.
  private readonly note = holdWhilePressed(() => this.readNote())
  readonly invalid = computed(() => this.note().invalid)
  protected readonly errors = computed(() => this.note().errors)
  protected readonly shownHint = computed(() => this.note().hint)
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
    () => this.shownHint() !== '' || this.invalid() || this.countShown()
  )
  readonly describedBy = computed(() => (this.noteShown() ? this.noteId : null))

  private readNote(): FieldNote {
    const state = this.field()()
    const invalid = state.touched() && state.invalid()
    return {invalid, errors: invalid ? state.errors() : [], hint: this.hint()}
  }
}
