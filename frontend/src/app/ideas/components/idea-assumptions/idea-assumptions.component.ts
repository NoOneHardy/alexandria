import {Component, computed, inject, input, viewChildren} from '@angular/core'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {AssumptionState} from '@alexandria/common/assumption-state-schema'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateAssumptionText} from '../../validation/validate-assumption-text'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {IdeaAssumptionComponent} from '../idea-assumption/idea-assumption.component'

// What needs a second look comes first.
const STATE_ORDER: Record<AssumptionState, number> = {
  refuted: 0,
  untested: 1,
  confirmed: 2
}

@Component({
  selector: 'alx-idea-assumptions',
  imports: [
    FormOpenerDirective,
    DraftFormComponent,
    IconComponent,
    IdeaAssumptionComponent
  ],
  templateUrl: './idea-assumptions.component.html'
})
export class IdeaAssumptionsComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly assumptions = input.required<Assumption[]>()
  protected readonly orderedAssumptions = computed(() =>
    this.assumptions().toSorted(
      (one, other) => STATE_ORDER[one.state] - STATE_ORDER[other.state]
    )
  )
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
  protected readonly validateText = validateAssumptionText
  protected readonly newAssumptionKey = computed(() =>
    this.forms.buildRowKey('assumptions', 'new')
  )
  private readonly shownAssumptions = viewChildren(IdeaAssumptionComponent)

  /** Leads to the state of an Assumption from elsewhere on the page. */
  openState(assumptionId: string): void {
    this.shownAssumptions()
      .find((shown) => shown.assumption().id === assumptionId)
      ?.openState()
  }
}
