import {Component, computed, inject, input} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaFormsService} from '../../services/idea-forms.service'

/**
 * Says where a change was started why it was not saved: in its form, beside the
 * button for it, or with `formKey` null at the top of the Idea's page.
 */
@Component({
  selector: 'alx-idea-save-refusal',
  imports: [IconComponent],
  templateUrl: './idea-save-refusal.component.html',
  styleUrl: './idea-save-refusal.component.scss'
})
export class IdeaSaveRefusalComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly formKey = input.required<string | null>()
  /** Whether the form holds a text the person wrote, which then stays. */
  readonly keepsText = input(false)
  protected readonly refusal = computed(() =>
    this.forms.findRefusal(this.formKey())
  )
}
