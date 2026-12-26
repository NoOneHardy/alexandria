import type {AssumptionState} from '@alexandria/common/assumption-state-schema'
import type {IconName} from '../../../shared/models/icon-name'

export const ASSUMPTION_STATE_ICONS: Record<AssumptionState, IconName> = {
  untested: 'circle-dashed',
  confirmed: 'check',
  refuted: 'warning'
}
