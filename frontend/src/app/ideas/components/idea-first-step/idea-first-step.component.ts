import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {Component, computed, inject, input, output} from '@angular/core'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateFirstStep} from '../../validation/validate-first-step'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'

@Component({
  selector: 'alx-idea-first-step',
  imports: [
    CdkMenu,
    CdkMenuItem,
    FormOpenerDirective,
    IconComponent,
    DraftFormComponent,
    MenuTriggerDirective
  ],
  templateUrl: './idea-first-step.component.html'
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

  // The menu leaves with the First Step, so the focus goes on to the
  // button that writes a new one.
  focusOpener(): void {
    this.forms.focusOpener(this.formKey())
  }
}
