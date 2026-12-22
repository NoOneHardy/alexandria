import {ConeGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {buildLawnBench} from './build-lawn-bench'
import {buildBlock} from './build-block'
import {buildLawn} from './build-lawn'
import {buildPillar} from './build-pillar'
import {LAWN_HEIGHT} from './lawn-height'

export function buildLampPost(): BuildingPart[] {
  const poleTop = 2.4
  const parts: BuildingPart[] = [
    buildLawn(),
    ['stone', buildPillar(0.6, 0.06, 0, LAWN_HEIGHT, 0, 12)],
    ['stone', buildPillar(0.18, 0.3, 0, 0.12, 0)],
    ['trim', buildPillar(0.07, poleTop - 0.42, 0, 0.42, 0)],
    ['trim', buildBlock(0.34, 0.06, 0.34, 0, poleTop)],
    ['glass', buildBlock(0.26, 0.36, 0.26, 0, poleTop + 0.06)],
    [
      'body',
      new ConeGeometry(0.28, 0.24, 4)
        .rotateY(Math.PI / 4)
        .translate(0, poleTop + 0.54, 0)
    ],
    ['trim', buildBlock(1.1, 0.05, 0.05, 0, 2.05)],
    ...buildLawnBench(0.5, -0.6, 0.65)
  ]
  for (const x of [-0.34, 0.34]) {
    parts.push(['body', buildBlock(0.38, 0.75, 0.04, x, 1.3)])
  }
  for (const [x, z] of [
    [0.75, 0.45],
    [-0.75, -0.5],
    [0.6, -0.7]
  ] as const) {
    parts.push(['foliage', buildBlock(0.36, 0.26, 0.36, x, LAWN_HEIGHT, z)])
  }
  return parts
}
