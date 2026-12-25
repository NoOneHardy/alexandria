import type {Idea} from './idea-schema.ts'
import {ideaStageSchema} from './idea-stage-schema.ts'
import type {LifecycleStage} from './lifecycle-stage-schema.ts'

// The stage a Building shows: the one a Shelved Idea left, and null for an
// Other-type Idea, which has none.
export function findLifecycleStage(
  idea: Pick<Idea, 'stage' | 'shelvedFrom'>
): LifecycleStage | null {
  return idea.stage === ideaStageSchema.enum.shelved
    ? idea.shelvedFrom
    : idea.stage
}
