import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Idea} from '@alexandria/common/idea-schema'

/** The change that Graduated the Idea. */
export function findGraduation({
  contributions
}: Pick<Idea, 'contributions'>): Contribution | undefined {
  return contributions.findLast(
    ({kind}) => kind === contributionKindSchema.enum.graduated
  )
}
