import type {Building} from '@alexandria/common/building-schema'
import {type PerspectiveCamera, Vector3} from 'three'
import type {Pin} from '../models/pin'
import type {ViewFrame} from '../models/view-frame'
import {convertToCanvas} from './convert-to-canvas'

const WIDTH_PX = 22
const WIDTH_ON_NARROW_CANVAS_PX = 16
const NARROW_CANVAS_PX = 700
const HEIGHT_PER_WIDTH = 1.25
const GAP_ABOVE_BUILDING = 0.2
// How high a Building is taken to be whose model is still loading.
const UNKNOWN_HEIGHT = 1

/** Pins that stand on their Buildings, those further away first. */
export function placePins(
  buildings: readonly Building[],
  heights: ReadonlyMap<Building, number>,
  camera: PerspectiveCamera,
  viewport: ViewFrame['viewport']
): Pin[] {
  const width =
    viewport.width < NARROW_CANVAS_PX ? WIDTH_ON_NARROW_CANVAS_PX : WIDTH_PX
  const height = width * HEIGHT_PER_WIDTH
  return buildings
    .map((building) => ({
      building,
      tip: new Vector3(
        building.position.x,
        (heights.get(building) ?? UNKNOWN_HEIGHT) + GAP_ABOVE_BUILDING,
        building.position.z
      ).project(camera)
    }))
    .filter(({tip}) => tip.z <= 1)
    .sort((one, other) => other.tip.z - one.tip.z)
    .map(({building, tip}) => {
      const {x, y} = convertToCanvas(tip, viewport)
      return {building, left: x - width / 2, top: y - height, width, height}
    })
}
