import type {Contribution} from '@alexandria/common/contribution-schema'
import {expect} from 'vitest'

export function buildContribution(
  fields: Pick<Contribution, 'kind' | 'body' | 'accountId'> &
    Partial<Contribution>
): Contribution {
  return {
    questionId: null,
    assumptionId: null,
    linkRelationship: null,
    note: null,
    previousBody: null,
    decidedProposal: null,
    accountName: expect.any(String) as string,
    agentClientId: null,
    agentName:
      fields.agentClientId == null ? null : (expect.any(String) as string),
    createdAt: expect.any(String) as string,
    ...fields
  }
}
