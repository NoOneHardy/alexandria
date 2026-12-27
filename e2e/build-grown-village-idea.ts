import type {Building} from '../common/src/building-schema.ts'
import type {Idea} from '../common/src/idea-schema.ts'
import {buildVillageContribution} from './build-village-contribution.ts'
import {buildVillageIdea} from './build-village-idea.ts'

/**
 * The Idea of an invented Building that was captured and became Explored so many
 * days ago. It needs the person, because it can move on.
 */
export function buildGrownVillageIdea(
  building: Building,
  daysAgo: {captured: number; explored: number}
): Idea {
  return buildVillageIdea(building, {
    stage: 'explored',
    missingRequirements: [],
    contributions: [
      buildVillageContribution(
        {kind: 'captured', body: `What ${building.title} is`},
        daysAgo.captured
      ),
      buildVillageContribution(
        {kind: 'stage-changed', body: 'explored'},
        daysAgo.explored
      )
    ]
  })
}
