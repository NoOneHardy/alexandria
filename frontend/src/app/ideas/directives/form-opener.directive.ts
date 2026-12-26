import {Directive, inject, input} from '@angular/core'
import {IdeaFormsService} from '../services/idea-forms.service'

/**
 * A button that opens a form of the Idea shown. The form gives the focus back
 * to it when it closes.
 */
@Directive({
  selector: '[alxFormOpener]',
  host: {'[id]': 'forms.buildOpenerId(formKey())', '(click)': 'open()'}
})
export class FormOpenerDirective {
  protected readonly forms = inject(IdeaFormsService)
  readonly formKey = input.required<string>({alias: 'alxFormOpener'})

  protected open(): void {
    this.forms.open(this.formKey())
  }
}
