import {Component, computed, inject, input} from '@angular/core'
import {IconComponent} from '../icon/icon.component'
import {FormsService} from '../../services/forms.service'

/**
 * Says where a change was started why it was not saved: in its form, beside the
 * button for it, or with `formKey` null at the top of the page.
 */
@Component({
  selector: 'alx-save-refusal',
  imports: [IconComponent],
  templateUrl: './save-refusal.component.html',
  styleUrl: './save-refusal.component.scss'
})
export class SaveRefusalComponent {
  protected readonly forms = inject(FormsService)
  readonly formKey = input.required<string | null>()
  /** Whether the form holds a text the person wrote, which then stays. */
  readonly keepsText = input(false)
  protected readonly refusal = computed(() =>
    this.forms.findRefusal(this.formKey())
  )
}
