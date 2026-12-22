import {ConeGeometry, IcosahedronGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildGableRoof} from './build-gable-roof'
import {buildHipRoof} from './build-hip-roof'
import {buildPillar} from './build-pillar'
import {buildTree} from './build-tree'
import {buildWindow} from './build-window'

const ENTRANCE_SIDE_BUILDERS = {
  trees: buildEntranceTree,
  cypresses: buildCypress,
  urns: buildUrn
}

export function buildMansion(
  besideEntrance: keyof typeof ENTRANCE_SIDE_BUILDERS
): BuildingPart[] {
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.9, 0.16, 2.5, 0, 0, -0.15)],
    ['body', buildBlock(1.3, 2.3, 1.7, 0, 0.16, -0.3)],
    ['body', buildBlock(0.78, 1.7, 1.4, -1.0, 0.16, -0.35)],
    ['body', buildBlock(0.78, 1.7, 1.4, 1.0, 0.16, -0.35)],
    ['trim', buildBlock(1.36, 0.1, 1.76, 0, 2.46, -0.3)],
    ['trim', buildBlock(2.86, 0.08, 1.46, 0, 1.06, -0.35)],
    ['roof', buildHipRoof(1.6, 1.0, 2.0, 0, 2.56, -0.3)],
    ['roof', buildHipRoof(0.92, 0.7, 1.6, -1.0, 1.86, -0.35)],
    ['roof', buildHipRoof(0.92, 0.7, 1.6, 1.0, 1.86, -0.35)],
    ['stone', buildBlock(0.24, 0.7, 0.24, -0.4, 2.9, -0.75)],
    ['stone', buildBlock(0.24, 0.7, 0.24, 0.4, 2.9, -0.75)],
    ['trim', buildBlock(1.3, 0.1, 0.62, 0, 1.1, 0.86)],
    ['trim', buildGableRoof(1.3, 0.34, 0.62, 0, 1.2, 0.86, FACING.front)],
    ['stone', buildBlock(1.4, 0.08, 0.8, 0, 0.16, 0.9)],
    ['stone', buildBlock(1.0, 0.08, 0.2, 0, 0.08, 1.36)],
    ...buildDoor(FACING.front, 0.4, 0.8, 0, 0.24, 0.55)
  ]
  for (const x of [-0.55, -0.2, 0.2, 0.55]) {
    parts.push(['trim', buildPillar(0.06, 0.86, x, 0.24, 1.12, 10)])
  }
  for (const x of [-0.4, 0.4]) {
    parts.push(...buildWindow(FACING.front, 0.26, 0.42, x, 1.72, 0.55))
  }
  parts.push(...buildWindow(FACING.front, 0.3, 0.42, 0, 1.72, 0.55))
  for (const x of [-1.0, 1.0]) {
    parts.push(
      ...buildWindow(FACING.front, 0.32, 0.44, x, 0.48, 0.35),
      ...buildWindow(FACING.front, 0.32, 0.4, x, 1.3, 0.35)
    )
  }
  for (const [angle, x] of [
    [FACING.left, -1.39],
    [FACING.right, 1.39]
  ] as const) {
    parts.push(
      ...buildWindow(angle, 0.3, 0.42, x, 0.48, -0.35),
      ...buildWindow(angle, 0.3, 0.4, x, 1.3, -0.35)
    )
  }
  parts.push(
    ['foliage', buildBlock(0.7, 0.32, 0.26, -1.0, 0.16, 0.7)],
    ['foliage', buildBlock(0.7, 0.32, 0.26, 1.0, 0.16, 0.7)]
  )
  for (const x of [-1.15, 1.15]) {
    parts.push(...ENTRANCE_SIDE_BUILDERS[besideEntrance](x))
  }
  return parts
}

function buildEntranceTree(x: number): BuildingPart[] {
  return buildTree(x, 1.15, 0.9, 'foliage')
}

function buildCypress(x: number): BuildingPart[] {
  return [
    ['wood', buildPillar(0.05, 0.2, x, 0, 1.15, 6)],
    ['foliage', new ConeGeometry(0.2, 1.3, 7).translate(x, 0.8, 1.15)]
  ]
}

function buildUrn(x: number): BuildingPart[] {
  return [
    ['stone', buildBlock(0.34, 0.4, 0.34, x, 0, 1.15)],
    ['trim', buildPillar(0.16, 0.18, x, 0.4, 1.15)],
    ['foliage', new IcosahedronGeometry(0.2).translate(x, 0.7, 1.15)]
  ]
}
