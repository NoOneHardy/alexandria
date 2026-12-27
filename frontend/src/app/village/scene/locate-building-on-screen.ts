import type {Building} from '@alexandria/common/building-schema'
import {type Camera, Raycaster, Vector2, Vector3} from 'three'
import type {PlacedBuildings} from '../models/placed-buildings'
import {measureBuildingBoxes} from './measure-building-boxes'
import {pickBuilding} from './pick-building'

const SAMPLED_HEIGHTS = 8

// Returns a point in normalised device coordinates that picks this Building,
// so never one where another Building or something else lies over it.
export function locateBuildingOnScreen(
  building: Building,
  camera: Camera,
  placed: PlacedBuildings,
  isCovered: (point: Vector2) => boolean = () => false
): Vector2 | undefined {
  const height = measureBuildingBoxes(placed).get(building)?.max.y ?? 0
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
    if (picked === building && !isCovered(point)) return point
  }
  return undefined
}
