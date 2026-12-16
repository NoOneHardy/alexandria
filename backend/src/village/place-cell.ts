import type {VillagePosition} from '@alexandria/common/village-position-schema'
import type {VillageCell} from './models/village-cell.ts'
import {NEIGHBOURHOOD_SPACING} from './neighbourhood-spacing.ts'

export function placeCell({x, z}: VillageCell): VillagePosition {
  return {x: x * NEIGHBOURHOOD_SPACING, z: z * NEIGHBOURHOOD_SPACING}
}
