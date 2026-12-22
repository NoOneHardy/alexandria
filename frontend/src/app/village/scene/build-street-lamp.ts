import {ConeGeometry} from 'three'
import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'
import {buildPillar} from './build-pillar'

export function buildStreetLamp(): ModelPart[] {
  const poleTop = 1.35
  return [
    ['stone', buildPillar(0.12, 0.12, 0, 0, 0)],
    ['roof', buildPillar(0.045, poleTop, 0, 0, 0)],
    ['trim', buildBlock(0.2, 0.24, 0.2, 0, poleTop)],
    [
      'roof',
      new ConeGeometry(0.2, 0.14, 4)
        .rotateY(Math.PI / 4)
        .translate(0, poleTop + 0.31, 0)
    ]
  ]
}
