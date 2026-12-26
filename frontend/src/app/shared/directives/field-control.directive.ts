import {Directive, inject} from '@angular/core'
import {FieldComponent} from '../components/field/field.component'

/** The input, text area or select inside an `alx-field`. */
@Directive({
  selector: '[alxFieldControl]',
  host: {
    class: 'alx-control',
    '[id]': 'field.controlId',
    '[attr.aria-invalid]': 'field.invalid()',
    '[attr.aria-describedby]': 'field.describedBy()'
  }
})
export class FieldControlDirective {
  protected readonly field = inject(FieldComponent)
}
