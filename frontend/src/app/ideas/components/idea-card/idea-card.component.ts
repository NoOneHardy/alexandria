import {Component, input} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {RouterLink} from '@angular/router'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'

@Component({
  selector: 'alx-idea-card',
  imports: [
    HasRefutedAssumptionPipe,
    LifecycleProgressComponent,
    RouterLink,
    StageLabelPipe
  ],
  templateUrl: './idea-card.component.html',
  styleUrl: './idea-card.component.scss',
  host: {class: 'alx-card'}
})
export class IdeaCardComponent {
  readonly idea = input.required<Idea>()
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly shelved = ideaStageSchema.enum.shelved
}
