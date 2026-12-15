import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {turnParts} from './turn-parts'

// A framed window with a sill on the wall that faces `angle`.
export function buildWindow(
  angle: number,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number
): BuildingPart[] {
  return turnParts(
    [
      ['trim', buildBlock(width + 0.08, height + 0.08, 0.04, 0, -0.04, 0.02)],
      ['glass', buildBlock(width, height, 0.06, 0, 0, 0.03)],
      ['trim', buildBlock(width + 0.14, 0.05, 0.1, 0, -0.07, 0.05)]
    ],
    angle,
    x,
    y,
    z
  )
}
