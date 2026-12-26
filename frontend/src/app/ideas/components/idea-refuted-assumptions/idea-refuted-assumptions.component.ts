import {Component, computed, inject, input, output} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {listRefutedAssumptions} from '../../services/list-refuted-assumptions'
import {needsRethinking} from '../../services/needs-rethinking'

/**
 * Says that an Assumption of the Idea is Refuted: with what to do about it
 * while that is what the Idea needs, and later in one line.
 */
@Component({
  selector: 'alx-idea-refuted-assumptions',
  imports: [FormOpenerDirective, IconComponent],
  templateUrl: './idea-refuted-assumptions.component.html',
  styleUrl: './idea-refuted-assumptions.component.scss'
})
export class IdeaRefutedAssumptionsComponent {
  private readonly forms = inject(IdeaFormsService)
  readonly idea = input.required<Idea>()
  readonly hasOpenProposal = input.required<boolean>()
  /** The form for the state of this Assumption is wanted. */
  readonly stateRequested = output<string>()
  readonly listRequested = output()
  protected readonly refuted = computed(() =>
    listRefutedAssumptions(this.idea())
  )
  protected readonly needsRethinking = computed(() =>
    needsRethinking(this.idea(), this.hasOpenProposal())
  )
  protected readonly coreStatementKey = computed(() =>
    this.forms.buildKey('core-statement')
  )
}
