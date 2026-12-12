import type {IdeaStage} from './idea-stage-schema.ts'
import type {LifecycleStage} from './lifecycle-stage-schema.ts'

// Shelved and Graduated Ideas, and Other Ideas without a stage, never move
// through the Lifecycle until something else changes them.
export function isMovableStage(
  stage: IdeaStage | null
): stage is Exclude<LifecycleStage, 'graduated'> {
  return stage !== null && stage !== 'shelved' && stage !== 'graduated'
}
