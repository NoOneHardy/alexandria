import type {Building} from '@alexandria/common/building-schema'
import type {Vector2} from 'three'

/** Points up the middle of a Building, in pixels on the canvas. */
export interface BuildingOnCanvas {
  building: Building
  points: Vector2[]
}
