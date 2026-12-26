import {Component, computed, inject, input, signal} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {MatIconButton} from '@angular/material/button'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import type {Assumption} from '@alexandria/common/assumption-schema'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {
  type AssumptionState,
  assumptionStateSchema
} from '@alexandria/common/assumption-state-schema'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import {MenuFocusDirective} from '../../../shared/directives/menu-focus.directive'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateAssumptionNote} from '../../validation/validate-assumption-note'
import {validateAssumptionText} from '../../validation/validate-assumption-text'
import {IdeaDraftFormComponent} from '../idea-draft-form/idea-draft-form.component'

/** One Assumption of an Idea, with its state and what can be changed on it. */
@Component({
  selector: 'alx-idea-assumption',
  imports: [
    FormOpenerDirective,
    IdeaDraftFormComponent,
    FormField,
    IconComponent,
    LongTextComponent,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MenuFocusDirective,
    MatRadioButton,
    MatRadioGroup
  ],
  templateUrl: './idea-assumption.component.html',
  styleUrl: './idea-assumption.component.scss'
})
export class IdeaAssumptionComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly assumption = input.required<Assumption>()
  readonly readOnly = input.required<boolean>()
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
  protected readonly validateText = validateAssumptionText
  protected readonly validateNote = validateAssumptionNote
  protected readonly textKey = computed(() =>
    this.forms.buildRowKey('assumptions', this.assumption().id, 'text')
  )
  protected readonly stateKey = computed(() =>
    this.forms.buildRowKey('assumptions', this.assumption().id, 'state')
  )
  protected readonly moreButtonId = computed(
    () => `more-for-assumption-${this.assumption().id}`
  )
  // The note is a draft, and the state chosen beside it goes with it.
  protected readonly stateForm = form(
    signal<{state: AssumptionState}>({state: 'untested'})
  )

  openState(): void {
    this.forms.open(this.stateKey(), this.moreButtonId())
  }

  protected chooseState(choice: string): void {
    const state = assumptionStateSchema.safeParse(choice)
    if (state.success) this.stateForm.state().value.set(state.data)
  }

  protected readonly saveText = (text: string): Promise<boolean> =>
    this.editAssumption()({id: this.assumption().id, text})

  protected readonly saveState = (note: string): Promise<boolean> =>
    this.setAssumptionState()({
      assumptionId: this.assumption().id,
      state: this.stateForm.state().value(),
      ...(note === '' ? {} : {note})
    })
}
