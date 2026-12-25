import {Component, computed, inject, input, output} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateFirstStep} from '../../validation/validate-first-step'
import {IdeaDraftFormComponent} from '../idea-draft-form/idea-draft-form.component'

@Component({
  selector: 'alx-idea-first-step',
  imports: [
    FormOpenerDirective,
    IdeaDraftFormComponent,
    IconComponent,
    MatButton
  ],
  templateUrl: './idea-first-step.component.html',
  styleUrl: './idea-first-step.component.scss',
  host: {class: 'alx-entries'}
})
export class IdeaFirstStepComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly firstStep = input.required<string | null>()
  readonly readOnly = input.required<boolean>()
  readonly saveFirstStep =
    input.required<(firstStep: string) => Promise<boolean>>()
  readonly cleared = output()
  protected readonly firstStepLimit = FIRST_STEP_MAX_LENGTH
  protected readonly validateText = validateFirstStep
  protected readonly formKey = computed(() =>
    this.forms.buildRowKey('first-step')
  )

  /** Where the button for a missing First Step leads. */
  openForm(): void {
    this.forms.open(this.formKey())
  }

  // The Clear button leaves with the First Step, so the focus goes on to the
  // button that writes a new one.
  focusOpener(): void {
    this.forms.focusOpener(this.formKey())
  }
}
