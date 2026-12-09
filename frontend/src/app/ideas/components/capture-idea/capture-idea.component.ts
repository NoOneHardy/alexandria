import {Component, inject, signal} from '@angular/core'
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {coreStatementMaxLength} from '@alexandria/common/capture-idea-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {IDEA_TYPE_LABELS} from '../../models/idea-type-labels'
import {IdeasService} from '../../services/ideas.service'

@Component({
  selector: 'alx-capture-idea',
  imports: [
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatRadioButton,
    MatRadioGroup,
    ReactiveFormsModule
  ],
  templateUrl: './capture-idea.component.html'
})
export class CaptureIdeaComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly coreStatementLimit = coreStatementMaxLength
  protected readonly questionTextLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly assumptionTextLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly saveFailed = signal(false)

  protected readonly form = new FormGroup({
    coreStatement: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.pattern(/\S/),
        trimmedMaxLength(this.coreStatementLimit)
      ]
    }),
    ideaType: new FormControl<IdeaType | null>(null, (control) =>
      Validators.required(control)
    ),
    questions: new FormControl('', {
      nonNullable: true,
      validators: [eachLineMaxLength(QUESTION_TEXT_MAX_LENGTH)]
    }),
    assumptions: new FormControl('', {
      nonNullable: true,
      validators: [eachLineMaxLength(ASSUMPTION_TEXT_MAX_LENGTH)]
    })
  })

  protected async capture(): Promise<void> {
    this.saveFailed.set(false)
    const {coreStatement, ideaType, questions, assumptions} =
      this.form.getRawValue()
    if (this.form.invalid || ideaType === null) {
      this.form.markAllAsTouched()
      return
    }
    try {
      await this.ideas.capture({
        coreStatement: coreStatement.trim(),
        ideaType,
        problemIds: [],
        questions: splitLines(questions),
        assumptions: splitLines(assumptions)
      })
      this.form.reset()
    } catch {
      this.saveFailed.set(true)
    }
  }
}

function trimmedMaxLength(max: number) {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    control.value.trim().length > max
      ? {
          maxlength: {
            requiredLength: max,
            actualLength: control.value.trim().length
          }
        }
      : null
}

function eachLineMaxLength(max: number) {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    splitLines(control.value).some((line) => line.length > max)
      ? {lineMaxLength: {requiredLength: max}}
      : null
}

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}
