import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

@Pipe({name: 'stageLabel'})
export class StageLabelPipe implements PipeTransform {
  transform(stage: Idea['stage']): string {
    return stage === null ? 'Outside the Lifecycle' : STAGE_LABELS[stage]
  }
}
