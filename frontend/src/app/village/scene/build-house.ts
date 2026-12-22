import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildGableRoof} from './build-gable-roof'
import {buildTree} from './build-tree'
import {buildWindow} from './build-window'

const GARDEN_BUILDERS = {
  hedges: buildHedge,
  trees: buildGardenTree,
  'flower-beds': buildFlowerBed
}

export function buildHouse(
  frontGarden: keyof typeof GARDEN_BUILDERS,
  chimneySide: 'left' | 'right'
): BuildingPart[] {
  const chimneyX = chimneySide === 'left' ? -0.55 : 0.55
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.2, 0.14, 1.9)],
    ['body', buildBlock(1.9, 1.6, 1.5, 0, 0.14)],
    ['trim', buildBlock(1.96, 0.08, 1.56, 0, 0.9)],
    ['roof', buildGableRoof(1.95, 0.85, 2.15, 0, 1.74, 0)],
    ['stone', buildBlock(0.28, 1.0, 0.28, chimneyX, 2.0, -0.35)],
    ['stone', buildBlock(0.34, 0.08, 0.34, chimneyX, 3.0, -0.35)],
    ...buildDoor(FACING.front, 0.38, 0.66, 0, 0.14, 0.75),
    ['roof', buildBlock(0.7, 0.06, 0.35, 0, 0.92, 0.92)],
    ['stone', buildBlock(0.6, 0.07, 0.3, 0, 0, 0.98)],
    ...buildWindow(FACING.front, 0.34, 0.36, -0.58, 0.45, 0.75),
    ...buildWindow(FACING.front, 0.34, 0.36, 0.58, 0.45, 0.75),
    ...buildWindow(FACING.front, 0.3, 0.34, -0.58, 1.2, 0.75),
    ...buildWindow(FACING.front, 0.3, 0.34, 0, 1.2, 0.75),
    ...buildWindow(FACING.front, 0.3, 0.34, 0.58, 1.2, 0.75),
    ...buildWindow(FACING.back, 0.34, 0.36, 0, 0.45, -0.75)
  ]
  for (const angle of [FACING.left, FACING.right]) {
    const x = angle === FACING.right ? 0.95 : -0.95
    parts.push(
      ...buildWindow(angle, 0.3, 0.34, x, 0.45, 0),
      ...buildWindow(angle, 0.3, 0.34, x, 1.2, 0)
    )
  }
  for (const x of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) {
    parts.push(['wood', buildBlock(0.06, 0.3, 0.06, x, 0, 1.27)])
  }
  parts.push(
    ['wood', buildBlock(0.66, 0.04, 0.04, -0.6, 0.2, 1.27)],
    ['wood', buildBlock(0.66, 0.04, 0.04, 0.6, 0.2, 1.27)]
  )
  for (const x of [-0.62, 0.62]) {
    parts.push(...GARDEN_BUILDERS[frontGarden](x))
  }
  return parts
}

function buildHedge(x: number): BuildingPart[] {
  return [['foliage', buildBlock(0.5, 0.3, 0.25, x, 0.14, 1.0)]]
}

function buildGardenTree(x: number): BuildingPart[] {
  return buildTree(x, 1.02, 0.8, 'foliage')
}

function buildFlowerBed(x: number): BuildingPart[] {
  const parts: BuildingPart[] = [
    ['wood', buildBlock(0.56, 0.12, 0.28, x, 0, 1.08)]
  ]
  for (const flowerX of [x - 0.18, x, x + 0.18]) {
    parts.push(
      ['foliage', buildBlock(0.12, 0.12, 0.12, flowerX, 0.12, 1.08)],
      ['trim', buildBlock(0.08, 0.06, 0.08, flowerX, 0.24, 1.08)]
    )
  }
  return parts
}
