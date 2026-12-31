import {Directive, inject, input} from '@angular/core'
import {FormsService} from '../services/forms.service'

/**
 * A button that opens a form of the record shown. The form gives the focus back
 * to it when it closes. An entry of a menu calls `open` of `FormsService` with
 * the ID of the menu's button instead.
 */
@Directive({
  selector: '[alxFormOpener]',
  host: {'[id]': 'forms.buildOpenerId(formKey())', '(click)': 'open()'}
})
export class FormOpenerDirective {
  protected readonly forms = inject(FormsService)
  readonly formKey = input.required<string>({alias: 'alxFormOpener'})

  protected open(): void {
    this.forms.open(this.formKey())
  }
}
