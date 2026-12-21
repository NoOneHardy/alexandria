import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import type {MergeIdeas} from '@alexandria/common/merge-ideas-schema'

export interface ApprovedMerge extends Omit<MergeIdeas, 'originals'> {
  ideaIds: string[]
  proposal: DecidedMergeProposal
}
