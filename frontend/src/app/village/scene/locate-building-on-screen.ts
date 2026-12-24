import type {Building} from '@alexandria/common/building-schema'
import {Box3, type Camera, Raycaster, Vector2, Vector3} from 'three'
import type {PlacedBuildings} from '../models/placed-buildings'
import {pickBuilding} from './pick-building'

const SAMPLED_HEIGHTS = 8

// Returns a point in normalised device coordinates that picks this Building,
// so never one where another Building stands in front of it.
export function locateBuildingOnScreen(
  building: Building,
  camera: Camera,
  placed: PlacedBuildings
): Vector2 | undefined {
  const height = measureHeight(building, placed)
  const raycaster = new Raycaster()
  for (let step = 1; step <= SAMPLED_HEIGHTS; step++) {
    const onScreen = new Vector3(
      building.position.x,
      height * (1 - step / (SAMPLED_HEIGHTS + 1)),
      building.position.z
    ).project(camera)
    const outOfView =
      Math.abs(onScreen.x) > 1 || Math.abs(onScreen.y) > 1 || onScreen.z > 1
    if (outOfView) continue
    const point = new Vector2(onScreen.x, onScreen.y)
    raycaster.setFromCamera(point, camera)
    const picked = pickBuilding(raycaster, placed)
    if (picked === building) return point
  }
  return undefined
}

function measureHeight(
  building: Building,
  {instances, customBuildings}: PlacedBuildings
): number {
  const bounds = new Box3()
  for (const {mesh, buildings} of instances) {
    if (!buildings.includes(building)) continue
    mesh.geometry.computeBoundingBox()
    if (mesh.geometry.boundingBox !== null) {
      bounds.union(mesh.geometry.boundingBox)
    }
  }
  for (const custom of customBuildings) {
    if (custom.building === building) bounds.expandByObject(custom.model)
  }
  return bounds.isEmpty() ? 0 : bounds.max.y
}
