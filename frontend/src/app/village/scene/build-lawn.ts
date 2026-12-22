import {CylinderGeometry} from 'three'
import type {ModelPart} from '../models/model-part'
import {LAWN_HEIGHT} from './lawn-height'

export function buildLawn(): ModelPart {
  return [
    'foliage',
    new CylinderGeometry(1.25, 1.3, LAWN_HEIGHT, 12).translate(
      0,
      LAWN_HEIGHT / 2,
      0
    )
  ]
}
