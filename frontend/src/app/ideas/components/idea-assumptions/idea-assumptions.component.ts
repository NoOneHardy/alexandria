import {DOCUMENT} from '@angular/common'
import {
  Component,
  Injector,
  afterNextRender,
  inject,
  input,
  signal
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import type {Assumption} from '@alexandria/common/assumption-schema'
import {
  type AssumptionState,
  assumptionStateSchema
} from '@alexandria/common/assumption-state-schema'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {AutofocusDirective} from '../../../shared/directives/autofocus.directive'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {validateAssumptionNote} from '../../validation/validate-assumption-note'
import {validateAssumptionText} from '../../validation/validate-assumption-text'

type AssumptionPart = 'text' | 'state'

@Component({
  selector: 'alx-idea-assumptions',
  imports: [
    AutofocusDirective,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatRadioButton,
    MatRadioGroup
  ],
  templateUrl: './idea-assumptions.component.html',
  styleUrl: './idea-assumptions.component.scss'
})
export class IdeaAssumptionsComponent {
  readonly assumptions = input.required<Assumption[]>()
  readonly readOnly = input.required<boolean>()
  readonly addAssumption = input.required<(text: string) => Promise<boolean>>()
  readonly editAssumption =
    input.required<
      (assumption: Pick<Assumption, 'id' | 'text'>) => Promise<boolean>
    >()
  readonly setAssumptionState =
    input.required<
      (
        change: Pick<SetAssumptionState, 'assumptionId' | 'state' | 'note'>
      ) => Promise<boolean>
    >()
  protected readonly textLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly noteLimit = ASSUMPTION_NOTE_MAX_LENGTH
  protected readonly states = assumptionStateSchema.options
  protected readonly stateLabels = ASSUMPTION_STATE_LABELS
  private readonly editing = signal<{
    assumptionId: string
    part: AssumptionPart
  } | null>(null)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  protected readonly newAssumptionForm = form(
    signal({text: ''}),
    (assumption) => {
      validateAssumptionText(assumption.text)
    },
    {
      submission: {
        action: async (assumption) => {
          if (await this.addAssumption()(assumption.text().value().trim())) {
            assumption().reset({text: ''})
          }
        }
      }
    }
  )
  protected readonly textForm = form(
    signal({text: ''}),
    (assumption) => {
      validateAssumptionText(assumption.text)
    },
    {
      submission: {
        action: async (assumption) => {
          const id = this.editing()?.assumptionId
          if (id === undefined) return
          const text = assumption.text().value().trim()
          if (await this.editAssumption()({id, text})) this.closeEditor()
        }
      }
    }
  )
  protected readonly stateForm = form(
    signal<{state: AssumptionState; note: string}>({
      state: 'untested',
      note: ''
    }),
    (change) => {
      validateAssumptionNote(change.note)
    },
    {
      submission: {
        action: async (change) => {
          const assumptionId = this.editing()?.assumptionId
          if (assumptionId === undefined) return
          const {state, note} = change().value()
          const trimmedNote = note.trim()
          const saved = await this.setAssumptionState()({
            assumptionId,
            state,
            ...(trimmedNote === '' ? {} : {note: trimmedNote})
          })
          if (saved) this.closeEditor()
        }
      }
    }
  )

  protected closeEditor(): void {
    const editing = this.editing()
    if (editing === null) return
    this.editing.set(null)
    afterNextRender(
      () =>
        this.document
          .getElementById(
            this.buildButtonId(editing.assumptionId, editing.part)
          )
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected buildButtonId(assumptionId: string, part: AssumptionPart): string {
    return `assumption-${assumptionId}-${part}`
  }

  protected isEditing(assumption: Assumption, part?: AssumptionPart): boolean {
    const editing = this.editing()
    return (
      !this.readOnly() &&
      editing?.assumptionId === assumption.id &&
      (part === undefined || editing.part === part)
    )
  }

  protected openEditor(assumption: Assumption, part: AssumptionPart): void {
    if (part === 'text') this.textForm().reset({text: assumption.text})
    else {
      this.stateForm().reset({
        state: assumption.state,
        note: assumption.note ?? ''
      })
    }
    this.editing.set({assumptionId: assumption.id, part})
  }
}
