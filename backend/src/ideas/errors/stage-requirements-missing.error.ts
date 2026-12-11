import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'

const REQUIREMENT_DESCRIPTIONS: Record<StageRequirement, string> = {
  problem: 'a linked Problem',
  scale: 'a Scale',
  'answered-blocking-questions': 'an answer to every Blocking Question',
  'first-step': 'a First Step'
}

export class StageRequirementsMissingError extends Error {
  override name = 'StageRequirementsMissingError'
  statusCode = 409
  readonly missingRequirements: StageRequirement[]

  constructor(stage: LifecycleStage, missingRequirements: StageRequirement[]) {
    super(
      `The Idea cannot move to ${stage} yet; it still needs ${missingRequirements
        .map((requirement) => REQUIREMENT_DESCRIPTIONS[requirement])
        .join(', ')}`
    )
    this.missingRequirements = missingRequirements
  }
}
