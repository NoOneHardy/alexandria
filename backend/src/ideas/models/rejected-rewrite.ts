import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'

export interface RejectedRewrite {
  ideaId: string
  proposal: DecidedCoreStatementProposal
  rejectionReason: string | null
}
