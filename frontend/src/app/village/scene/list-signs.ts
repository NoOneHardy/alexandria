import type {Building} from '@alexandria/common/building-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {Sign} from '../models/sign'

/** Those with the most Buildings come first, as they choose their place first. */
export function listSigns({neighbourhoods, buildings}: VillagePlan): Sign[] {
  const homes = [
    ...neighbourhoods.map(({problemId, title}) => ({problemId, title})),
    {problemId: null, title: 'Brickyard'}
  ]
  return homes
    .map((home) => ({
      ...home,
      buildings: buildings.filter(
        ({homeProblemId}) => homeProblemId === home.problemId
      )
    }))
    .filter((home) => home.buildings.length > 0)
    .map((home) => ({...home, ...measureExtent(home.buildings)}))
    .sort((one, other) => other.buildings.length - one.buildings.length)
}

function measureExtent(
  buildings: readonly Building[]
): Pick<Sign, 'middle' | 'halfWidth' | 'halfDepth'> {
  const across = measureAxis(buildings.map(({position}) => position.x))
  const inDepth = measureAxis(buildings.map(({position}) => position.z))
  return {
    middle: {x: across.middle, z: inDepth.middle},
    halfWidth: across.half,
    halfDepth: inDepth.half
  }
}

function measureAxis(places: number[]): {middle: number; half: number} {
  const first = Math.min(...places)
  const last = Math.max(...places)
  return {middle: (first + last) / 2, half: (last - first) / 2}
}
