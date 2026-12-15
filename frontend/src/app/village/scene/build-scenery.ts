import {CylinderGeometry, DodecahedronGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {buildTree} from './build-tree'
import {placeParts} from './place-parts'

export function buildScenery(): BuildingPart[] {
  return [
    [
      'foliage',
      new CylinderGeometry(1.25, 1.3, 0.06, 12).translate(0, 0.03, 0)
    ],
    ...buildTree(-0.45, -0.35, 1.5, 'body'),
    ...buildTree(0.5, -0.1, 1.15, 'body'),
    ...buildTree(-0.1, 0.6, 0.9, 'body'),
    ...placeParts(
      [
        ['wood', buildBlock(0.6, 0.05, 0.2, 0, 0.22, 0)],
        ['wood', buildBlock(0.6, 0.18, 0.04, 0, 0.27, -0.1)],
        ['wood', buildBlock(0.05, 0.22, 0.16, -0.25)],
        ['wood', buildBlock(0.05, 0.22, 0.16, 0.25)]
      ],
      -0.4,
      0.55,
      0.06,
      0.65
    ),
    ['stone', new DodecahedronGeometry(0.16).translate(-0.75, 0.16, 0.35)],
    ['stone', new DodecahedronGeometry(0.1).translate(-0.58, 0.1, 0.5)],
    ['stone', new DodecahedronGeometry(0.12).translate(0.85, 0.12, -0.65)]
  ]
}
