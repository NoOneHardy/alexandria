import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {placeParts} from './place-parts'

export function buildDoor(
  angle: number,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number
): BuildingPart[] {
  return placeParts(
    [
      ['trim', buildBlock(width + 0.1, height + 0.05, 0.04, 0, 0, 0.02)],
      ['wood', buildBlock(width, height, 0.07, 0, 0, 0.035)],
      ['trim', buildBlock(0.05, 0.05, 0.04, width * 0.3, height * 0.45, 0.08)]
    ],
    angle,
    x,
    y,
    z
  )
}
