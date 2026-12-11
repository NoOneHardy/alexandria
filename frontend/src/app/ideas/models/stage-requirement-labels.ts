import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'

export const STAGE_REQUIREMENT_LABELS: Record<StageRequirement, string> = {
  problem: 'A linked Problem',
  scale: 'A Scale',
  'answered-blocking-questions': 'An answer to every Blocking Question',
  'first-step': 'A First Step'
}
