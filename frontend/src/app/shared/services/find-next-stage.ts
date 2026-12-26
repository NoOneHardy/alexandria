import type {Idea} from '@alexandria/common/idea-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'

const stages = lifecycleStageSchema.options

/** The stage after the one an Idea is in, or null when it can't move. */
export function findNextStage({
  stage
}: Pick<Idea, 'stage'>): LifecycleStage | null {
  return isMovableStage(stage)
    ? (stages[stages.indexOf(stage) + 1] ?? null)
    : null
}
