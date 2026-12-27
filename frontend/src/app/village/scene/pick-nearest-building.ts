import type {Building} from '@alexandria/common/building-schema'
import type {Vector2} from 'three'
import type {BuildingOnCanvas} from '../models/building-on-canvas'

/** The Building closest to the point, for a press that just misses it. */
export function pickNearestBuilding(
  point: Vector2,
  buildings: readonly BuildingOnCanvas[],
  reach: number
): Building | undefined {
  let nearest: Building | undefined
  let nearestDistance = reach
  for (const {building, points} of buildings) {
    for (const buildingPoint of points) {
      const distance = buildingPoint.distanceTo(point)
      if (distance >= nearestDistance) continue
      nearest = building
      nearestDistance = distance
    }
  }
  return nearest
}
