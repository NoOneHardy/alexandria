import {Directive, input, model, output} from '@angular/core'
import type {FormValueControl} from '@angular/forms/signals'

/**
 * A native radio button for one value of a field in which nothing may be chosen
 * yet: `[formField]` alone only takes fields that always hold a text. The whole
 * group carries the same `[formField]`.
 */
@Directive({
  selector: 'input[type=radio][alxRadioChoice]',
  host: {
    '[name]': 'name()',
    '[checked]': 'value() === alxRadioChoice()',
    '(change)': 'value.set(alxRadioChoice())',
    '(click)': 'keepWhileReadonly($event)',
    '(blur)': 'touch.emit()'
  }
})
export class RadioChoiceDirective<T> implements FormValueControl<T | null> {
  readonly alxRadioChoice = input.required<T>()
  readonly value = model<T | null>(null)
  readonly name = input('')
  readonly readonly = input(false)
  readonly touch = output()

  // Browsers ignore `readonly` on radio buttons, and disabling one would take
  // the focus from it.
  protected keepWhileReadonly(event: Event): void {
    if (this.readonly()) event.preventDefault()
  }
}
