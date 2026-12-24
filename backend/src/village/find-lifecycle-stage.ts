import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'

// The stage a Building shows: the one a Shelved Idea left, and null for an
// Other-type Idea, which has none.
export function findLifecycleStage(
  idea: Pick<Idea, 'stage' | 'shelvedFrom'>
): LifecycleStage | null {
  return idea.stage === ideaStageSchema.enum.shelved
    ? idea.shelvedFrom
    : idea.stage
}
