import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'

export function buildMergeProposal(
  proposal: Partial<MergeProposal> & Pick<MergeProposal, 'id'>
): MergeProposal {
  return {
    kind: 'merge',
    state: 'open',
    originals: [
      {id: 'idea-1', title: 'Tea-minded kettle'},
      {id: 'idea-2', title: 'Self-warming teapot'}
    ],
    title: 'Tea set that knows you',
    coreStatement: 'Tea things that remember how you take tea',
    ideaType: 'business',
    reason: 'Both keep tea the way each person takes it',
    accountId: 'account-1',
    accountName: 'Ada Lovelace',
    agentClientId: 'client-1',
    agentName: 'Claude',
    createdAt: '2026-12-13T09:30:00.000Z',
    approvedTitle: null,
    approvedCoreStatement: null,
    rejectionReason: null,
    decidingAccountId: null,
    decidingAccountName: null,
    decidedAt: null,
    ...proposal
  }
}
