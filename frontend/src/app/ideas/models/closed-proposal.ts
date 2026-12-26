import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import type {MergeTexts} from './merge-texts'

/** A Merge Proposal that can no longer be decided. */
export interface ClosedProposal {
  proposal: MergeProposal
  /** Why, in whole sentences. */
  reason: string
  /** What the person had edited, or null when they changed nothing. */
  writtenTexts: MergeTexts | null
  /** Why the person was about to reject it, as far as it was written. */
  writtenRejection: string | null
  /** The Ideas that are left for a Merge by hand. None once it was decided. */
  mergeableIdeas: Idea[]
}
