import {Component, computed, input} from '@angular/core'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'

const stages = lifecycleStageSchema.options

@Component({
  selector: 'alx-lifecycle-progress',
  imports: [StageLabelPipe],
  templateUrl: './lifecycle-progress.component.html',
  styleUrl: './lifecycle-progress.component.scss'
})
export class LifecycleProgressComponent {
  readonly stage = input.required<LifecycleStage>()
  protected readonly stages = stages
  protected readonly position = computed(() => stages.indexOf(this.stage()))
}
