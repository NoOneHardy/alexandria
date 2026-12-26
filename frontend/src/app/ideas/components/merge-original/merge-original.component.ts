import {Component, computed, input, output} from '@angular/core'
import {RouterLink} from '@angular/router'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {countNoun} from '../../../shared/services/count-noun'
import {StageAndTypePipe} from '../../pipes/stage-and-type.pipe'
import {listInheritance} from '../../services/list-inheritance'
import {listLeftBehind} from '../../services/list-left-behind'
import {ASSUMPTION_STATE_ICONS} from '../idea-assumption/assumption-state-icons'

/** One of the Ideas of a Merge, with what goes along and what stays behind. */
@Component({
  selector: 'alx-merge-original',
  imports: [
    BuildingComponent,
    IconComponent,
    IdeaBuildingPipe,
    RouterLink,
    StageAndTypePipe
  ],
  templateUrl: './merge-original.component.html',
  styleUrl: './merge-original.component.scss'
})
export class MergeOriginalComponent {
  readonly idea = input.required<Idea>()
  /** How many Ideas of the Merge have a Problem, by its ID. */
  readonly ideaCountByProblem = input.required<ReadonlyMap<string, number>>()
  readonly removable = input.required<boolean>()
  readonly textUsable = input.required<boolean>()
  readonly leftOut = output()
  readonly coreStatementUsed = output()
  protected readonly stateLabels = ASSUMPTION_STATE_LABELS
  protected readonly stateIcons = ASSUMPTION_STATE_ICONS
  protected readonly inherited = computed(() => listInheritance([this.idea()]))
  protected readonly inheritedTexts = computed(() => {
    const {questions, assumptions} = this.inherited()
    return [
      countNoun(questions.length, 'open Question'),
      countNoun(assumptions.length, 'Assumption')
    ]
      .filter((text) => text !== null)
      .join(', ')
  })
  protected readonly leftBehind = computed(
    () => listLeftBehind(this.idea()).join(', ') || 'nothing'
  )
}
