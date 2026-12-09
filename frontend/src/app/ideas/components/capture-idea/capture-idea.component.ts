import {Component, inject, signal} from '@angular/core'
import {
  type AbstractControl,
  FormArray,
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
import {IDEA_TYPE_HINTS} from '../../models/idea-type-hints'
import {IDEA_TYPE_LABELS} from '../../models/idea-type-labels'
import {IdeasService} from '../../services/ideas.service'
import {EntryListComponent} from '../entry-list/entry-list.component'

@Component({
  selector: 'alx-capture-idea',
  imports: [
    EntryListComponent,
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
  templateUrl: './capture-idea.component.html',
  styleUrl: './capture-idea.component.scss'
})
export class CaptureIdeaComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeHints = IDEA_TYPE_HINTS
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
    questions: new FormArray<FormControl<string>>([]),
    assumptions: new FormArray<FormControl<string>>([])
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
        questions: dropBlankEntries(questions),
        assumptions: dropBlankEntries(assumptions)
      })
      this.form.reset()
      this.form.controls.questions.clear()
      this.form.controls.assumptions.clear()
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

function dropBlankEntries(entries: string[]): string[] {
  return entries.map((entry) => entry.trim()).filter((entry) => entry !== '')
}
