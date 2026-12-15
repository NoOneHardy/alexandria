import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'

export function buildBrick(): BuildingPart[] {
  return [
    ['wood', buildBlock(1.3, 0.12, 0.9)],
    ['wood', buildBlock(1.3, 0.06, 0.12, 0, 0.12, -0.36)],
    ['wood', buildBlock(1.3, 0.06, 0.12, 0, 0.12, 0.36)],
    ['body', buildBlock(0.58, 0.26, 0.78, -0.31, 0.18)],
    ['body', buildBlock(0.58, 0.26, 0.78, 0.31, 0.18)],
    [
      'body',
      buildBlock(0.78, 0.26, 0.58).rotateY(0.25).translate(0.05, 0.44, 0)
    ]
  ]
}
