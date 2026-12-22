import {IcosahedronGeometry} from 'three'
import type {ModelPart} from '../models/model-part'
import type {MaterialSlot} from '../models/material-slot'
import {buildPillar} from './build-pillar'

export function buildTree(
  x: number,
  z: number,
  height: number,
  crown: MaterialSlot
): ModelPart[] {
  return [
    ['wood', buildPillar(0.06, height * 0.45, x, 0, z, 6)],
    [
      crown,
      new IcosahedronGeometry(height * 0.32).translate(x, height * 0.66, z)
    ]
  ]
}
