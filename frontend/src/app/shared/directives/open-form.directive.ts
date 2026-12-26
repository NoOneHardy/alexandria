import {
  afterNextRender,
  Directive,
  inject,
  Injector,
  input
} from '@angular/core'
import {FormsService} from '../services/forms.service'

/**
 * A form of the record shown while it stands open where its result will stand.
 * Escape closes it, and what was typed in it stays.
 */
@Directive({
  selector: '[alxOpenForm]',
  host: {class: 'alx-open-form', '(keydown.escape)': 'close()'}
})
export class OpenFormDirective {
  private readonly forms = inject(FormsService)
  private readonly injector = inject(Injector)
  readonly formKey = input.required<string>({alias: 'alxOpenForm'})

  protected close(): void {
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
