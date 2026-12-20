import {
  Component,
  effect,
  type ElementRef,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel,
  MatSuffix
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {validateFirstStep} from '../../validation/validate-first-step'

@Component({
  selector: 'alx-idea-first-step',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    MatSuffix
  ],
  templateUrl: './idea-first-step.component.html',
  styleUrl: './idea-first-step.component.scss'
})
export class IdeaFirstStepComponent {
  readonly firstStep = input.required<string | null>()
  readonly readOnly = input.required<boolean>()
  readonly saveFirstStep =
    input.required<(firstStep: string) => Promise<boolean>>()
  readonly cleared = output()
  protected readonly firstStepLimit = FIRST_STEP_MAX_LENGTH
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field')
  protected readonly firstStepForm = form(
    signal({firstStep: ''}),
    (step) => {
      validateFirstStep(step.firstStep)
    },
    {
      submission: {
        action: async (step) => {
          await this.saveFirstStep()(step.firstStep().value().trim())
        }
      }
    }
  )

  constructor() {
    // Only a change to the saved First Step refills the field, so another
    // change to the Idea leaves an unsaved draft alone.
    effect(() => {
      this.firstStepForm().reset({firstStep: this.firstStep() ?? ''})
    })
  }

  // The Clear button leaves with the First Step, so focus needs a place that
  // stays.
  focusField(): void {
    this.field()?.nativeElement.focus()
  }
}
