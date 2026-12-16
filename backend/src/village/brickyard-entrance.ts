import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {NEIGHBOURHOOD_SPACING} from './neighbourhood-spacing.ts'

// Where the paths meet the Brickyard, on the edge of the centre Neighbourhood.
export const BRICKYARD_ENTRANCE: VillagePosition = {
  x: 0,
  z: -NEIGHBOURHOOD_SPACING / 2
}
