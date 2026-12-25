import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import {listStageRequirements} from '@alexandria/common/list-stage-requirements'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import type {GateFacts} from './models/gate-facts.ts'

const GATES: Record<StageRequirement, (facts: GateFacts) => boolean> = {
  problem: ({problemCount}) => problemCount > 0,
  scale: ({hasScale}) => hasScale,
  'answered-blocking-questions': ({unansweredBlockingQuestionCount}) =>
    unansweredBlockingQuestionCount === 0,
  'first-step': ({hasFirstStep}) => hasFirstStep
}

export function listMissingRequirements(
  targetStage: LifecycleStage,
  facts: GateFacts
): StageRequirement[] {
  return listStageRequirements(targetStage).filter(
    (requirement) => !GATES[requirement](facts)
  )
}
