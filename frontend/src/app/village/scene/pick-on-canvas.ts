import type {Building} from '@alexandria/common/building-schema'
import {type PerspectiveCamera, Raycaster, Vector2, Vector3} from 'three'
import type {BuildingOnCanvas} from '../models/building-on-canvas'
import type {Pin} from '../models/pin'
import type {PlacedBuildings} from '../models/placed-buildings'
import type {PressReach} from '../models/press-reach'
import type {ViewFrame} from '../models/view-frame'
import {convertToCanvas} from './convert-to-canvas'
import {pickBuilding} from './pick-building'
import {pickNearestBuilding} from './pick-nearest-building'
import {pickPin} from './pick-pin'

// The middle of the ground floor of a small Building.
const FOOT_HEIGHT = 0.15

interface Pickable {
  pins: readonly Pin[]
  placed: PlacedBuildings
  heights: ReadonlyMap<Building, number>
  camera: PerspectiveCamera
  viewport: ViewFrame['viewport']
}

/**
 * The Building a press on the canvas means. A pin comes first, because it lies
 * over every Building.
 */
export function pickOnCanvas(
  point: Vector2,
  {pins, placed, heights, camera, viewport}: Pickable,
  reach: PressReach
): Building | undefined {
  const pinned = pickPin(point, pins, reach.besidePin)
  if (pinned !== undefined) return pinned
  const raycaster = new Raycaster()
  raycaster.setFromCamera(
    new Vector2(
      (point.x / viewport.width) * 2 - 1,
      1 - (point.y / viewport.height) * 2
    ),
    camera
  )
  return (
    pickBuilding(raycaster, placed) ??
    pickNearestBuilding(
      point,
      locateBuildings(heights, camera, viewport),
      reach.besideBuilding
    )
  )
}

function locateBuildings(
  heights: ReadonlyMap<Building, number>,
  camera: PerspectiveCamera,
  viewport: ViewFrame['viewport']
): BuildingOnCanvas[] {
  return [...heights].map(([building, height]) => ({
    building,
    points: [FOOT_HEIGHT, height / 2, height]
      .map((y) =>
        new Vector3(building.position.x, y, building.position.z).project(camera)
      )
      .filter((onScreen) => onScreen.z <= 1)
      .map((onScreen) => convertToCanvas(onScreen, viewport))
  }))
}
