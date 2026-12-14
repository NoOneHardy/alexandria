import {Component, inject, signal} from '@angular/core'
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {MatOption, MatSelect} from '@angular/material/select'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {IDEA_TYPE_HINTS} from '../../models/idea-type-hints'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {IdeasService} from '../../services/ideas.service'
import {CORE_STATEMENT_VALIDATORS} from '../../validators/core-statement-validators'
import {TITLE_VALIDATORS} from '../../validators/title-validators'
import {CoreStatementFieldComponent} from '../core-statement-field/core-statement-field.component'
import {EntryListComponent} from '../entry-list/entry-list.component'
import {TitleFieldComponent} from '../title-field/title-field.component'

@Component({
  selector: 'alx-capture-idea',
  imports: [
    CoreStatementFieldComponent,
    EntryListComponent,
    MatButton,
    MatFormField,
    MatHint,
    MatLabel,
    MatOption,
    MatRadioButton,
    MatRadioGroup,
    MatSelect,
    ReactiveFormsModule,
    TitleFieldComponent
  ],
  templateUrl: './capture-idea.component.html',
  styleUrl: './capture-idea.component.scss'
})
export class CaptureIdeaComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeHints = IDEA_TYPE_HINTS
  protected readonly scales = scaleSchema.options
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly questionTextLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly assumptionTextLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly saveFailed = signal(false)

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: TITLE_VALIDATORS
    }),
    coreStatement: new FormControl('', {
      nonNullable: true,
      validators: CORE_STATEMENT_VALIDATORS
    }),
    ideaType: new FormControl<IdeaType | null>(null, (control) =>
      Validators.required(control)
    ),
    scale: new FormControl<Scale | null>(null),
    questions: new FormArray<FormControl<string>>([]),
    assumptions: new FormArray<FormControl<string>>([])
  })

  protected async capture(): Promise<void> {
    this.saveFailed.set(false)
    const {title, coreStatement, ideaType, scale, questions, assumptions} =
      this.form.getRawValue()
    if (this.form.invalid || ideaType === null) {
      this.form.markAllAsTouched()
      return
    }
    try {
      const outcome = await this.ideas.capture({
        title: title.trim(),
        coreStatement: coreStatement.trim(),
        ideaType,
        ...(scale === null ? {} : {scale}),
        problemIds: [],
        questions: dropBlankEntries(questions),
        assumptions: dropBlankEntries(assumptions)
      })
      if (outcome.status === 'title-taken') {
        this.form.controls.title.setErrors({taken: true})
        return
      }
      this.form.reset()
      this.form.controls.questions.clear()
      this.form.controls.assumptions.clear()
    } catch {
      this.saveFailed.set(true)
    }
  }
}

function dropBlankEntries(entries: string[]): string[] {
  return entries.map((entry) => entry.trim()).filter((entry) => entry !== '')
}
