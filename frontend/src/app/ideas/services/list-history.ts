import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'

/** The changes to an Idea, newest first. Its Notes are content, not changes. */
export function listHistory(contributions: Contribution[]): Contribution[] {
  return contributions
    .filter(({kind}) => kind !== contributionKindSchema.enum.note)
    .reverse()
}
