import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'

export function buildCar(x = 0, y = 0, z = 0): ModelPart[] {
  return [
    ['body', buildBlock(0.38, 0.26, 0.58, x, y, z)],
    ['glass', buildBlock(0.3, 0.12, 0.3, x, y + 0.26, z - 0.03)]
  ]
}
