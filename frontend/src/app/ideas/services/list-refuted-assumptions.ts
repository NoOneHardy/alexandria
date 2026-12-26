import type {Assumption} from '@alexandria/common/assumption-schema'
import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import type {Idea} from '@alexandria/common/idea-schema'

export function listRefutedAssumptions({
  assumptions
}: Pick<Idea, 'assumptions'>): Assumption[] {
  return assumptions.filter(
    ({state}) => state === assumptionStateSchema.enum.refuted
  )
}
