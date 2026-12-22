import {IcosahedronGeometry} from 'three'
import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'

export function buildPlanter(): ModelPart[] {
  return [
    ['stone', buildBlock(0.6, 0.22, 0.6)],
    ['foliage', new IcosahedronGeometry(0.22).translate(-0.08, 0.32, 0.06)],
    ['foliage', new IcosahedronGeometry(0.16).translate(0.14, 0.28, -0.12)]
  ]
}
