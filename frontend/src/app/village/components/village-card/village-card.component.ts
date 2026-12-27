import {Component, input, output} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import {FROM_VILLAGE} from '../../../shared/services/from-village'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'
import {StageOrTypePipe} from '../../../shared/pipes/stage-or-type.pipe'

/** Names the Idea of the selected Building and leads to it. */
@Component({
  selector: 'alx-village-card',
  imports: [IconComponent, IdeaNeedTextPipe, RouterLink, StageOrTypePipe],
  templateUrl: './village-card.component.html',
  styleUrl: './village-card.component.scss',
  host: {role: 'region', '[attr.aria-label]': "'Idea: ' + idea().title"}
})
export class VillageCardComponent {
  readonly idea = input.required<Idea>()
  /** Where its Building stands, or undefined in the Brickyard. */
  readonly neighbourhood = input.required<Neighbourhood | undefined>()
  readonly need = input.required<IdeaNeed | undefined>()
  readonly closed = output()
  protected readonly ideaQuery = {from: FROM_VILLAGE}
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
}
