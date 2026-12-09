import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'

interface GateFacts {
  problemCount: number
}

const GATES: Record<
  LifecycleStage,
  {requirement: StageRequirement; isMet: (facts: GateFacts) => boolean}[]
> = {
  spark: [],
  explored: [
    {requirement: 'problem', isMet: ({problemCount}) => problemCount > 0}
  ]
}

// Gates add up, so an Idea that lost a Problem still reports it later on.
export function listMissingRequirements(
  targetStage: LifecycleStage,
  facts: GateFacts
): StageRequirement[] {
  const stages = lifecycleStageSchema.options
  return stages
    .slice(0, stages.indexOf(targetStage) + 1)
    .flatMap((stage) => GATES[stage])
    .filter(({isMet}) => !isMet(facts))
    .map(({requirement}) => requirement)
}
