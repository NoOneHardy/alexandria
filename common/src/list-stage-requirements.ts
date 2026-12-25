import {
  type LifecycleStage,
  lifecycleStageSchema
} from './lifecycle-stage-schema.ts'
import type {StageRequirement} from './stage-requirement-schema.ts'

const NEW_REQUIREMENTS: Record<LifecycleStage, StageRequirement[]> = {
  spark: [],
  explored: ['problem'],
  shaped: ['scale', 'answered-blocking-questions'],
  ready: ['first-step'],
  // The link Graduation needs is checked by the graduate contract.
  graduated: []
}

/**
 * What an Idea needs to reach a stage. Requirements add up, so an Idea that
 * lost its Problem still needs one for every later stage.
 */
export function listStageRequirements(
  targetStage: LifecycleStage
): StageRequirement[] {
  const stages = lifecycleStageSchema.options
  return stages
    .slice(0, stages.indexOf(targetStage) + 1)
    .flatMap((stage) => NEW_REQUIREMENTS[stage])
}
