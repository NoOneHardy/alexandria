import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'

export interface ApprovedRewrite {
  ideaId: string
  coreStatement: string
  proposal: DecidedCoreStatementProposal
}
