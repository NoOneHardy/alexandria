import {CylinderGeometry, IcosahedronGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {buildLawn} from './build-lawn'
import {LAWN_HEIGHT} from './lawn-height'
import {placeParts} from './place-parts'

export function buildStatue(): BuildingPart[] {
  return [
    buildLawn(),
    ...placeParts(buildPlinth(), 0, 0, LAWN_HEIGHT, 0),
    ...placeParts(buildRobedFigure(), 0, 0, 0.98, 0),
    ...placeParts(buildRaisedLantern(), 0, 0, 0.98, 0),
    ['foliage', buildBlock(0.26, 0.3, 0.9, -0.85, LAWN_HEIGHT)],
    ['foliage', buildBlock(0.26, 0.3, 0.9, 0.85, LAWN_HEIGHT)]
  ]
}

function buildPlinth(): BuildingPart[] {
  return [
    ['stone', buildBlock(1.2, 0.12, 1.2)],
    ['stone', buildBlock(0.9, 0.12, 0.9, 0, 0.12)],
    ['stone', buildBlock(0.62, 0.6, 0.62, 0, 0.24)],
    ['trim', buildBlock(0.36, 0.2, 0.04, 0, 0.44, 0.32)],
    ['trim', buildBlock(0.74, 0.08, 0.74, 0, 0.84)]
  ]
}

function buildRobedFigure(): BuildingPart[] {
  return [
    ['body', new CylinderGeometry(0.16, 0.27, 0.8, 8).translate(0, 0.4, 0)],
    ['body', new CylinderGeometry(0.1, 0.2, 0.2, 8).translate(0, 0.9, 0)],
    ['body', new IcosahedronGeometry(0.15, 1).translate(0, 1.12, 0)],
    ['body', buildBlock(0.1, 0.55, 0.1).rotateZ(-0.6).translate(0.14, 0.8, 0)],
    [
      'body',
      buildBlock(0.1, 0.5, 0.1).rotateZ(-0.25).translate(-0.24, 0.37, 0.06)
    ]
  ]
}

function buildRaisedLantern(): BuildingPart[] {
  return [
    ['glass', buildBlock(0.14, 0.2, 0.14, 0.48, 1.24)],
    ['trim', buildBlock(0.18, 0.05, 0.18, 0.48, 1.44)]
  ]
}
