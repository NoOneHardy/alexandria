import type {VillagePlan} from '../common/src/village-plan-schema.ts'
import {buildVillageBuilding} from './build-village-building.ts'

/**
 * A Village whose Neighbourhood in the middle, named by this Problem, has no
 * room for more than a small sign.
 */
export function buildCrowdedVillage(
  title: string
): Pick<VillagePlan, 'neighbourhoods' | 'buildings'> {
  const position = {x: 0, z: 0}
  return {
    neighbourhoods: [
      {problemId: 'home', title, position},
      {problemId: 'around', title: 'Noise at night', position}
    ],
    buildings: [-3, 0, 3].flatMap((x) =>
      [-3, 0, 3].map((z) => {
        const place = `${String(x)} ${String(z)}`
        return buildVillageBuilding({
          ideaId: place,
          title: `Kettle ${place}`,
          position: {x, z},
          homeProblemId: x === 0 && z === 0 ? 'home' : 'around'
        })
      })
    )
  }
}
