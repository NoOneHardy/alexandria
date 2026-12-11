import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'

const STAGE_LABELS: Record<NonNullable<Idea['stage']>, string> = {
  spark: 'Spark',
  explored: 'Explored',
  shaped: 'Shaped',
  ready: 'Ready',
  shelved: 'Shelved'
}

@Pipe({name: 'stageLabel'})
export class StageLabelPipe implements PipeTransform {
  transform(stage: Idea['stage']): string {
    return stage === null ? 'Outside the Lifecycle' : STAGE_LABELS[stage]
  }
}
