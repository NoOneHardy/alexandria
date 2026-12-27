import type {Building} from '../common/src/building-schema.ts'
import type {Idea} from '../common/src/idea-schema.ts'
import {buildVillageContribution} from './build-village-contribution.ts'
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
      buildVillageContribution({
        kind: 'assumption-state-changed',
        body: 'refuted',
        assumptionId
      })
    ],
    ...idea
  })
}
