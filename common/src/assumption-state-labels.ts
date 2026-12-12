import type {AssumptionState} from './assumption-state-schema.ts'

export const ASSUMPTION_STATE_LABELS: Record<AssumptionState, string> = {
  untested: 'Untested',
  confirmed: 'Confirmed',
  refuted: 'Refuted'
}
