import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'
import {LAWN_HEIGHT} from './lawn-height'
import {placeParts} from './place-parts'

export function buildLawnBench(
  angle: number,
  x: number,
  z: number
): ModelPart[] {
  return placeParts(
    [
      ['wood', buildBlock(0.6, 0.05, 0.2, 0, 0.22, 0)],
      ['wood', buildBlock(0.6, 0.18, 0.04, 0, 0.27, -0.1)],
      ['wood', buildBlock(0.05, 0.22, 0.16, -0.25)],
      ['wood', buildBlock(0.05, 0.22, 0.16, 0.25)]
    ],
    angle,
    x,
    LAWN_HEIGHT,
    z
  )
}
