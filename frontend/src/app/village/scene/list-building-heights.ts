import type {Building} from '@alexandria/common/building-schema'
import type {Box3} from 'three'

export function listBuildingHeights(
  boxes: ReadonlyMap<Building, Box3>
): Map<Building, number> {
  return new Map([...boxes].map(([building, {max}]) => [building, max.y]))
}
