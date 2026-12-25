import type {Contribution} from '@alexandria/common/contribution-schema'

export function buildContribution(
  contribution: Partial<Contribution> & Pick<Contribution, 'kind' | 'body'>
): Contribution {
  return {
    questionId: null,
    assumptionId: null,
    linkRelationship: null,
    note: null,
    previousBody: null,
    decidedProposal: null,
    accountId: 'account-1',
    accountName: 'Ada Lovelace',
    agentClientId: null,
    agentName: null,
    createdAt: '2026-12-13T09:30:00.000Z',
    ...contribution
  }
}
