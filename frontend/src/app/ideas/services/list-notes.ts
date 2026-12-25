import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'

/** The Notes on an Idea, newest first. */
export function listNotes(contributions: Contribution[]): Contribution[] {
  return contributions
    .filter(({kind}) => kind === contributionKindSchema.enum.note)
    .reverse()
}
