import {Component, computed, input, output} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {FROM_VILLAGE} from '../../../shared/services/from-village'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'

/** Names the Idea of the selected Building and leads to it. */
@Component({
  selector: 'alx-village-card',
  imports: [IconComponent, IdeaNeedTextPipe, RouterLink],
  templateUrl: './village-card.component.html',
  styleUrl: './village-card.component.scss',
  host: {role: 'region', '[attr.aria-label]': "'Idea: ' + idea().title"}
})
export class VillageCardComponent {
  readonly idea = input.required<Idea>()
  /** What it was on a day in the past, or undefined today. */
  readonly ideaThen = input.required<Idea | undefined>()
  /** Where its Building stands, or undefined in the Brickyard. */
  readonly neighbourhood = input.required<Neighbourhood | undefined>()
  readonly need = input.required<IdeaNeed | undefined>()
  readonly closed = output()
  // Such as "Explored", "Explored then" or "Explored then, Shaped today".
  protected readonly stage = computed(() => {
    const {stage} = this.idea()
    const ideaThen = this.ideaThen()
    // Without a stage, the Idea Type alone says it all.
    if (stage === null) return null
    const today = STAGE_LABELS[stage]
    if (ideaThen === undefined || ideaThen.stage === null) {
      return {shown: today, today: null}
    }
    return {
      shown: `${STAGE_LABELS[ideaThen.stage]} then`,
      today: ideaThen.stage === stage ? null : today
    }
  })
  protected readonly ideaQuery = {from: FROM_VILLAGE}
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
}
