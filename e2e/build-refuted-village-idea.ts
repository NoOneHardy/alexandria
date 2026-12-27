import type {Building} from '../common/src/building-schema.ts'
import type {Idea} from '../common/src/idea-schema.ts'
import {buildVillageIdea} from './build-village-idea.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'

/** The Idea of an invented Building with an Assumption that was Refuted just now. */
export function buildRefutedVillageIdea(
  building: Building,
  idea: Partial<Idea> = {}
): Idea {
  const assumptionId = 'refuted'
  return buildVillageIdea(building, {
    assumptions: [
      {
        id: assumptionId,
        text: KETTLE_ASSUMPTION,
        state: 'refuted',
        note: null
      }
    ],
    contributions: [
      {
        kind: 'assumption-state-changed',
        body: 'refuted',
        questionId: null,
        assumptionId,
        linkRelationship: null,
        note: null,
        previousBody: null,
        decidedProposal: null,
        accountId: 'account',
        accountName: 'Ada Lovelace',
        agentClientId: null,
        agentName: null,
        createdAt: new Date().toISOString()
      }
    ],
    ...idea
  })
}
