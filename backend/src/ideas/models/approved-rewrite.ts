import type {DecidedProposal} from '@alexandria/common/decided-proposal-schema'

export interface ApprovedRewrite {
  ideaId: string
  coreStatement: string
  proposal: DecidedProposal
}
