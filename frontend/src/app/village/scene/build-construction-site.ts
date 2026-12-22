import {ConeGeometry} from 'three'
import type {BuildingPart} from '../models/building-part'
import {buildBarrel} from './build-barrel'
import {buildBlock} from './build-block'

const SUPPLY_BUILDERS = {
  planks: buildPlanks,
  barrels: buildBarrels,
  gravel: buildGravel
}

export function buildConstructionSite(
  supplies: keyof typeof SUPPLY_BUILDERS
): BuildingPart[] {
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.6, 0.14, 2.2)],
    ['body', buildBlock(2.1, 1.1, 0.18, 0, 0.14, -0.8)],
    ['body', buildBlock(0.18, 0.7, 1.4, -0.96, 0.14, -0.01)],
    ['body', buildBlock(0.18, 0.4, 0.8, 0.96, 0.14, -0.31)],
    ['body', buildBlock(0.7, 0.35, 0.18, -0.6, 0.14, 0.6)]
  ]
  for (const x of [-0.95, -0.3, 0.35, 1]) {
    parts.push(['wood', buildBlock(0.05, 1.7, 0.05, x, 0.14, -0.55)])
  }
  for (const y of [0.8, 1.5]) {
    parts.push(['wood', buildBlock(2.1, 0.05, 0.26, 0.02, y, -0.55)])
  }

  const mastX = 1.05
  const mastZ = -1.05
  const mastTop = 3.6
  parts.push(
    ['stone', buildBlock(0.45, 0.25, 0.45, mastX, 0.14, mastZ)],
    ['roof', buildBlock(0.14, mastTop - 0.39, 0.14, mastX, 0.39, mastZ)],
    ['roof', buildBlock(0.32, 0.3, 0.3, mastX, mastTop - 0.1, mastZ)],
    ['roof', buildBlock(2.4, 0.1, 0.1, mastX - 1.05, mastTop + 0.05, mastZ)],
    ['stone', buildBlock(0.3, 0.25, 0.22, mastX + 0.12, mastTop - 0.1, mastZ)],
    [
      'roof',
      new ConeGeometry(0.1, 0.5, 4).translate(mastX, mastTop + 0.45, mastZ)
    ],
    ['trim', buildBlock(0.015, 1.4, 0.015, -0.9, mastTop - 1.35, mastZ)],
    ['stone', buildBlock(0.12, 0.12, 0.12, -0.9, mastTop - 1.47, mastZ)]
  )

  parts.push(...SUPPLY_BUILDERS[supplies]())
  for (const [x, y] of [
    [-0.57, 0.14],
    [-0.33, 0.14],
    [-0.45, 0.3]
  ] as const) {
    parts.push(['body', buildBlock(0.22, 0.16, 0.34, x, y, 1.0)])
  }
  parts.push(['stone', buildBlock(0.4, 0.2, 0.3, -0.1, 0.14, 0.25)])
  return parts
}

function buildPlanks(): BuildingPart[] {
  return [0.14, 0.24, 0.34].map((y) => [
    'wood',
    buildBlock(0.8, 0.1, 0.32, 0.6, y, 0.95)
  ])
}

function buildBarrels(): BuildingPart[] {
  return [
    ...buildBarrel(0.35, 0.14, 0.9),
    ...buildBarrel(0.68, 0.14, 0.93),
    ...buildBarrel(1, 0.14, 0.8)
  ]
}

function buildGravel(): BuildingPart[] {
  return [
    ['stone', new ConeGeometry(0.42, 0.42, 9).translate(0.65, 0.35, 0.65)],
    ['wood', buildBlock(0.04, 0.6, 0.04, 0.72, 0.36, 0.65)]
  ]
}
