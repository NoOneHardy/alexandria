import type {Building} from '@alexandria/common/building-schema'
import {Box3} from 'three'
import type {PlacedBuildings} from '../models/placed-buildings'

/** One whose model is still loading is left out. */
export function measureBuildingHeights({
  instances,
  customBuildings
}: PlacedBuildings): Map<Building, number> {
  const heights = new Map<Building, number>()
  const include = (building: Building, height: number): void => {
    heights.set(building, Math.max(heights.get(building) ?? 0, height))
  }
  for (const {mesh, buildings} of instances) {
    mesh.geometry.computeBoundingBox()
    const height = mesh.geometry.boundingBox?.max.y ?? 0
    for (const building of buildings) include(building, height)
  }
  for (const {model, building} of customBuildings) {
    include(building, new Box3().setFromObject(model).max.y)
  }
  return heights
}
