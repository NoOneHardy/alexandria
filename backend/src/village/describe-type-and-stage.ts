import {describeShelvedStage} from '@alexandria/common/describe-shelved-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

export function describeTypeAndStage({
  ideaType,
  stage,
  shelvedFrom
}: Pick<Idea, 'ideaType' | 'stage' | 'shelvedFrom'>): string {
  const labels = [IDEA_TYPE_LABELS[ideaType]]
  if (stage === ideaStageSchema.enum.shelved) {
    labels.push(describeShelvedStage(shelvedFrom))
  } else if (stage !== null) {
    labels.push(STAGE_LABELS[stage])
  }
  return labels.join(' · ')
}
