import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'

export function buildProposal(
  proposal: Partial<CoreStatementProposal> & Pick<CoreStatementProposal, 'id'>
): CoreStatementProposal {
  return {
    kind: 'core-statement-rewrite',
    state: 'open',
    ideaId: 'idea-1',
    ideaTitle: 'Tea-minded kettle',
    coreStatement: 'A kettle that learns how you take tea',
    reason: 'Learning is more than remembering',
    accountId: 'account-1',
    accountName: 'Ada Lovelace',
    agentClientId: 'client-1',
    agentName: 'Claude',
    createdAt: '2026-12-13T09:30:00.000Z',
    approvedCoreStatement: null,
    rejectionReason: null,
    decidingAccountId: null,
    decidingAccountName: null,
    decidedAt: null,
    ...proposal
  }
}
