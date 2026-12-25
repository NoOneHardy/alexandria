import {Directive, inject, input} from '@angular/core'
import {IdeaFormsService} from '../services/idea-forms.service'

/**
 * A button that opens a form of the Idea shown. The form gives the focus back
 * to it when it closes, or to the element named by `focusReturnsTo` when the
 * button is gone by then, as an entry of a menu is.
 */
@Directive({
  selector: '[alxFormOpener]',
  host: {'[id]': 'id()', '(click)': 'open()'}
})
export class FormOpenerDirective {
  private readonly forms = inject(IdeaFormsService)
  readonly formKey = input.required<string>({alias: 'alxFormOpener'})
  readonly focusReturnsTo = input<string>()

  protected id(): string | null {
    return this.focusReturnsTo() === undefined
      ? this.forms.buildOpenerId(this.formKey())
      : null
  }

  protected open(): void {
    this.forms.open(this.formKey(), this.focusReturnsTo())
  }
}
