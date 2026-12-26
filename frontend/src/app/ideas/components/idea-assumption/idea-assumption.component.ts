import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {Component, computed, inject, input, signal} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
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
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import type {IconName} from '../../../shared/models/icon-name'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateAssumptionNote} from '../../validation/validate-assumption-note'
import {validateAssumptionText} from '../../validation/validate-assumption-text'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'

const STATE_ICONS: Record<AssumptionState, IconName> = {
  untested: 'circle-dashed',
  confirmed: 'check',
  refuted: 'warning'
}

/** One Assumption of an Idea, with its state and what can be changed on it. */
@Component({
  selector: 'alx-idea-assumption',
  imports: [
    CdkMenu,
    CdkMenuItem,
    FormField,
    IconComponent,
    DraftFormComponent,
    LongTextComponent,
    MenuTriggerDirective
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
  protected readonly stateIcons = STATE_ICONS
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
