import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {buildGlassBands} from './build-glass-bands'
import {buildPillar} from './build-pillar'
import {buildTree} from './build-tree'

export function buildSkyscraper(): BuildingPart[] {
  const towerTop = 5.2
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.5, 0.08, 2.5)],
    ['glass', buildBlock(1.7, 0.6, 1.7, 0, 0.08)],
    ['trim', buildBlock(1.95, 0.1, 1.95, 0, 0.68)],
    ['body', buildBlock(1.45, towerTop - 0.78, 1.45, 0, 0.78)],
    ...buildGlassBands(1.45, 1.45, 0.78, towerTop, 0.5, 0, 0),
    ['trim', buildBlock(1.6, 0.1, 1.6, 0, towerTop)],
    ['body', buildBlock(1.0, 0.9, 1.0, 0, towerTop + 0.1)],
    ...buildGlassBands(1.0, 1.0, towerTop + 0.1, towerTop + 1.0, 0.45, 0, 0),
    ['trim', buildBlock(1.12, 0.1, 1.12, 0, towerTop + 1.0)],
    ['stone', buildBlock(0.4, 0.3, 0.4, 0, towerTop + 1.1)],
    ['stone', buildPillar(0.03, 1.0, 0, towerTop + 1.4, 0, 6)]
  ]
  for (const [x, z] of [
    [-0.84, 0.84],
    [0.84, 0.84],
    [-0.84, -0.84],
    [0.84, -0.84]
  ] as const) {
    parts.push(['trim', buildBlock(0.1, 0.6, 0.1, x, 0.08, z)])
  }
  for (const y of [1.78, 2.78, 3.78]) {
    parts.push(['trim', buildBlock(1.7, 0.06, 0.3, 0, y, 0.85)])
    parts.push(['glass', buildBlock(1.7, 0.18, 0.02, 0, y + 0.06, 0.99)])
  }
  parts.push(
    ['trim', buildBlock(0.9, 0.08, 0.5, 0, 0.6, 1.0)],
    ...buildTree(-1.0, 1.0, 0.7, 'foliage'),
    ...buildTree(1.0, 1.0, 0.7, 'foliage')
  )
  return parts
}
