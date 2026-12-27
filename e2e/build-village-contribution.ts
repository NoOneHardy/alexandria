import type {Contribution} from '../common/src/contribution-schema.ts'

/** What was done to an invented Idea, this many days ago. */
export function buildVillageContribution(
  contribution: Pick<Contribution, 'kind' | 'body'> & Partial<Contribution>,
  daysAgo = 0
): Contribution {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return {
    questionId: null,
    assumptionId: null,
    linkRelationship: null,
    note: null,
    previousBody: null,
    decidedProposal: null,
    accountId: 'account',
    accountName: 'Ada Lovelace',
    agentClientId: null,
    agentName: null,
    createdAt: date.toISOString(),
    ...contribution
  }
}
