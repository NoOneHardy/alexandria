import type {DecidedProposal} from '@alexandria/common/decided-proposal-schema'

export interface RejectedRewrite {
  ideaId: string
  proposal: DecidedProposal
  rejectionReason: string | null
}
