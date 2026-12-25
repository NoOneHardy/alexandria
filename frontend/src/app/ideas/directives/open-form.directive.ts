import {
  afterNextRender,
  Directive,
  inject,
  Injector,
  input
} from '@angular/core'
import {IdeaFormsService} from '../services/idea-forms.service'

/**
 * A form of the Idea shown while it stands open where its result will stand.
 * Escape closes it, and what was typed in it stays.
 */
@Directive({
  selector: '[alxOpenForm]',
  host: {class: 'alx-open-form', '(keydown.escape)': 'closeOnEscape($event)'}
})
export class OpenFormDirective {
  private readonly forms = inject(IdeaFormsService)
  private readonly injector = inject(Injector)
  readonly formKey = input.required<string>({alias: 'alxOpenForm'})

  protected closeOnEscape({target}: Event): void {
    // An open select takes the Escape for itself.
    if (
      target instanceof Element &&
      target.closest('[aria-expanded="true"]') !== null
    ) {
      return
    }
    const formKey = this.formKey()
    // What was entered last reaches its draft only with a render, which the
    // form must still be there for.
    afterNextRender(
      () => {
        this.forms.close(formKey)
      },
      {injector: this.injector}
    )
  }
}
