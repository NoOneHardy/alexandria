import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import type {GateFacts} from './models/gate-facts.ts'

const GATES: Record<
  LifecycleStage,
  {requirement: StageRequirement; isMet: (facts: GateFacts) => boolean}[]
> = {
  spark: [],
  explored: [
    {requirement: 'problem', isMet: ({problemCount}) => problemCount > 0}
  ],
  shaped: [
    {requirement: 'scale', isMet: ({hasScale}) => hasScale},
    {
      requirement: 'answered-blocking-questions',
      isMet: ({unansweredBlockingQuestionCount}) =>
        unansweredBlockingQuestionCount === 0
    }
  ],
  ready: [{requirement: 'first-step', isMet: ({hasFirstStep}) => hasFirstStep}],
  // The link Graduation needs is checked by the graduate contract.
  graduated: []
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
