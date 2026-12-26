import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

/** Where an Idea stands and what it is, such as "Shaped · Software". */
@Pipe({name: 'stageAndType'})
export class StageAndTypePipe implements PipeTransform {
  transform({
    stage,
    shelvedFrom,
    ideaType
  }: Pick<Idea, 'stage' | 'shelvedFrom' | 'ideaType'>): string {
    const type = IDEA_TYPE_LABELS[ideaType]
    if (stage === null) return type
    const wasAt =
      stage === ideaStageSchema.enum.shelved && shelvedFrom !== null
        ? `, was ${STAGE_LABELS[shelvedFrom]}`
        : ''
    return `${STAGE_LABELS[stage]}${wasAt} · ${type}`
  }
}
