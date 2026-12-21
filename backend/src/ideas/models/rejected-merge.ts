import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'

export interface RejectedMerge {
  ideaIds: string[]
  proposal: DecidedMergeProposal
  rejectionReason: string | null
}
