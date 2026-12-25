import {Component, ElementRef, inject, signal} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {MatOption, MatSelect} from '@angular/material/select'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {CaptureIdeaDraft} from '../../models/capture-idea-draft'
import type {EntryDraft} from '../../models/entry-draft'
import {IdeasService} from '../../../shared/services/ideas.service'
import {captureIdeaFormSchema} from '../../validation/capture-idea-form-schema'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {EntryListComponent} from '../entry-list/entry-list.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'

const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Apps, tools, services',
  'physical-product': 'Things you can hold',
  business: 'Ventures and offers',
  'creative-work': 'Writing, art, media',
  other: 'Stays outside the Lifecycle'
}

function createEmptyDraft(): CaptureIdeaDraft {
  return {
    title: '',
    coreStatement: '',
    ideaType: null,
    scale: null,
    questions: [],
    assumptions: []
  }
}

@Component({
  selector: 'alx-capture-idea',
  imports: [
    CoreStatementFieldComponent,
    EntryListComponent,
    FormField,
    FormRoot,
    MatButton,
    MatFormField,
    MatHint,
    MatLabel,
    MatOption,
    MatRadioButton,
    MatRadioGroup,
    MatSelect,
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  protected readonly saveFailed = signal(false)

  protected readonly form = form(
    signal(createEmptyDraft()),
    captureIdeaFormSchema,
    {
      submission: {
        action: async (draft) => {
          this.saveFailed.set(false)
          const {
            title,
            coreStatement,
            ideaType,
            scale,
            questions,
            assumptions
          } = draft().value()
          if (ideaType === null) return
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
              return buildIdeaTitleTakenError(draft.title)
            }
            draft().reset(createEmptyDraft())
          } catch {
            this.saveFailed.set(true)
          }
          return undefined
        }
      }
    }
  )

  /** For what leads to this form from elsewhere on the page. */
  focusTitle(): void {
    this.host.nativeElement.querySelector('input')?.focus()
  }
}

function dropBlankEntries(entries: EntryDraft[]): string[] {
  return entries.map(({text}) => text.trim()).filter((text) => text !== '')
}
