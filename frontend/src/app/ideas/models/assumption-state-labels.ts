import type {AssumptionState} from '@alexandria/common/assumption-state-schema'

export const ASSUMPTION_STATE_LABELS: Record<AssumptionState, string> = {
  untested: 'Untested',
  confirmed: 'Confirmed',
  refuted: 'Refuted'
}
