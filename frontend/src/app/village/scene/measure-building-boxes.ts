import type {Building} from '@alexandria/common/building-schema'
import {Box3, Matrix4} from 'three'
import type {PlacedBuildings} from '../models/placed-buildings'

/** The space each Building takes up. One whose model is still loading is left out. */
export function measureBuildingBoxes({
  instances,
  customBuildings
}: PlacedBuildings): Map<Building, Box3> {
  const boxes = new Map<Building, Box3>()
  const include = (building: Building, part: Box3): void => {
    boxes.set(building, part.union(boxes.get(building) ?? new Box3()))
  }
  const matrix = new Matrix4()
  for (const {mesh, buildings} of instances) {
    mesh.geometry.computeBoundingBox()
    const {boundingBox} = mesh.geometry
    if (boundingBox === null) continue
    buildings.forEach((building, index) => {
      mesh.getMatrixAt(index, matrix)
      include(building, boundingBox.clone().applyMatrix4(matrix))
    })
  }
  for (const {model, building} of customBuildings) {
    include(building, new Box3().setFromObject(model))
  }
  return boxes
}
