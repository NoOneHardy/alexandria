import {DodecahedronGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {buildLawnBench} from './build-lawn-bench'
import {buildLawn} from './build-lawn'
import {buildTree} from './build-tree'

export function buildGrove(): BuildingPart[] {
  return [
    buildLawn(),
    ...buildTree(-0.45, -0.35, 1.5, 'body'),
    ...buildTree(0.5, -0.1, 1.15, 'body'),
    ...buildTree(-0.1, 0.6, 0.9, 'body'),
    ...buildLawnBench(-0.4, 0.55, 0.65),
    ['stone', new DodecahedronGeometry(0.16).translate(-0.75, 0.16, 0.35)],
    ['stone', new DodecahedronGeometry(0.1).translate(-0.58, 0.1, 0.5)],
    ['stone', new DodecahedronGeometry(0.12).translate(0.85, 0.12, -0.65)]
  ]
}
