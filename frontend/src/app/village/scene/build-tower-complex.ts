import {ConeGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildHipRoof} from './build-hip-roof'
import {buildPillar} from './build-pillar'
import {buildTower} from './build-tower'
import {buildTree} from './build-tree'
import {placeParts} from './place-parts'

const ROOF_GARDEN_BUILDERS = {
  trees: buildGardenTrees,
  pool: buildPool,
  pavilion: buildPavilion
}

export function buildTowerComplex(
  roofGarden: keyof typeof ROOF_GARDEN_BUILDERS
): BuildingPart[] {
  const podium = 0.75
  return [
    ['stone', buildBlock(2.95, 0.08, 2.95)],
    ['body', buildBlock(2.6, podium - 0.08, 2.4, 0, 0.08, -0.15)],
    ['glass', buildBlock(2.64, 0.34, 2.44, 0, 0.22, -0.15)],
    ['trim', buildBlock(2.7, 0.08, 2.5, 0, podium, -0.15)],
    ...buildTower(-0.6, -0.6, podium, 7.4, 1.0, 0.5),
    ...buildTower(-0.6, -0.6, 7.5, 8.3, 0.7, 0.4),
    [
      'stone',
      new ConeGeometry(0.2, 0.6, 4)
        .rotateY(Math.PI / 4)
        .translate(-0.6, 8.68, -0.6)
    ],
    ['stone', buildPillar(0.025, 1.0, -0.6, 8.98, -0.6, 6)],
    ...buildTower(0.7, -0.55, podium, 5.6, 0.9, 0.5),
    ['body', buildBlock(0.6, 0.6, 0.6, 0.7, 5.7, -0.55)],
    ['trim', buildBlock(0.7, 0.08, 0.7, 0.7, 6.3, -0.55)],
    ...buildTower(0.55, 0.6, podium, 3.6, 0.8, 0.5),
    ['stone', buildBlock(0.4, 0.25, 0.4, 0.55, 3.7, 0.6)],
    ['glass', buildBlock(0.36, 0.36, 0.5, 0.05, 4.2, -0.58)],
    ['trim', buildBlock(0.4, 0.06, 0.54, 0.05, 4.14, -0.58)],
    ['glass', buildBlock(0.36, 0.3, 0.5, 0.05, 2.6, -0.58)],
    ['trim', buildBlock(0.4, 0.06, 0.54, 0.05, 2.54, -0.58)],
    ['foliage', buildBlock(0.9, 0.12, 0.8, -0.65, podium + 0.08, 0.6)],
    ...buildDoor(FACING.front, 0.6, 0.5, -0.6, 0.08, 1.05),
    ['trim', buildBlock(1.0, 0.06, 0.4, -0.6, 0.62, 1.2)],
    ...buildTree(1.2, 1.2, 0.7, 'foliage'),
    ...buildTree(-1.2, 1.2, 0.7, 'foliage'),
    ...placeParts(
      ROOF_GARDEN_BUILDERS[roofGarden](),
      0,
      -0.65,
      podium + 0.2,
      0.6
    )
  ]
}

function buildGardenTrees(): BuildingPart[] {
  return [
    ...buildTree(-0.2, -0.15, 0.7, 'foliage'),
    ...buildTree(0.25, 0.2, 0.6, 'foliage')
  ]
}

function buildPool(): BuildingPart[] {
  return [
    ['trim', buildBlock(0.7, 0.06, 0.5)],
    ['glass', buildBlock(0.6, 0.02, 0.4, 0, 0.06)]
  ]
}

function buildPavilion(): BuildingPart[] {
  return [
    ['trim', buildPillar(0.03, 0.4, -0.23, 0, -0.2, 6)],
    ['trim', buildPillar(0.03, 0.4, 0.23, 0, -0.2, 6)],
    ['trim', buildPillar(0.03, 0.4, -0.23, 0, 0.2, 6)],
    ['trim', buildPillar(0.03, 0.4, 0.23, 0, 0.2, 6)],
    ['roof', buildHipRoof(0.64, 0.24, 0.58, 0, 0.4, 0)]
  ]
}
