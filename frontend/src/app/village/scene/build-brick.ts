import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'

const TOP_BRICKS = {
  crossed: {turn: 0.25, x: 0.05, y: 0.44, z: 0},
  askew: {turn: -0.7, x: -0.12, y: 0.44, z: 0.05},
  fallen: {turn: 0.5, x: 0.3, y: 0, z: 0.85}
}

export function buildBrick(topBrick: keyof typeof TOP_BRICKS): BuildingPart[] {
  const {turn, x, y, z} = TOP_BRICKS[topBrick]
  return [
    ['wood', buildBlock(1.3, 0.12, 0.9)],
    ['wood', buildBlock(1.3, 0.06, 0.12, 0, 0.12, -0.36)],
    ['wood', buildBlock(1.3, 0.06, 0.12, 0, 0.12, 0.36)],
    ['body', buildBlock(0.58, 0.26, 0.78, -0.31, 0.18)],
    ['body', buildBlock(0.58, 0.26, 0.78, 0.31, 0.18)],
    ['body', buildBlock(0.78, 0.26, 0.58).rotateY(turn).translate(x, y, z)]
  ]
}
