import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Idea} from '@alexandria/common/idea-schema'

/** The Contributions that chose the Scale of an Idea, the oldest first. */
export function listScaleChoices({
  contributions
}: Pick<Idea, 'contributions'>): Contribution[] {
  return contributions.filter(
    ({kind}) => kind === contributionKindSchema.enum['scale-set']
  )
}
