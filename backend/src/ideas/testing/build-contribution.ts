import type {Contribution} from '@alexandria/common/contribution-schema'

export function buildContribution(
  fields: Pick<Contribution, 'kind' | 'body' | 'accountId'> &
    Partial<Contribution>
): Contribution {
  return {
    questionId: null,
    assumptionId: null,
    note: null,
    previousBody: null,
    agentClientId: null,
    ...fields
  }
}
