import type {Building} from '../../../common/src/building-schema.ts'
import type {Idea} from '../../../common/src/idea-schema.ts'
import {buildVillageContribution} from '../../../e2e/build-village-contribution.ts'
import {buildVillageIdea} from '../../../e2e/build-village-idea.ts'

/** An Idea that gives the Village a timeline and needs nothing. */
export function buildIdeaWithPast(building: Building): Idea {
  return buildVillageIdea(building, {
    contributions: [
      buildVillageContribution({kind: 'captured', body: building.title}, 30)
    ]
  })
}
