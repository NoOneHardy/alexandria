import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {buildPillar} from './build-pillar'

const FORECOURT_BUILDERS = {
  'one-car': () => buildCar(-0.55),
  'two-cars': () => [...buildCar(-0.55), ...buildCar(-0.05)],
  'market-stall': buildMarketStall
}

export function buildSupermarket(
  forecourt: keyof typeof FORECOURT_BUILDERS
): BuildingPart[] {
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.95, 0.05, 2.7, 0, 0, 0.05)],
    ['body', buildBlock(2.7, 1.15, 1.6, 0, 0.05, -0.5)],
    ['trim', buildBlock(2.8, 0.14, 1.7, 0, 1.2, -0.5)],
    ['stone', buildBlock(0.6, 0.3, 0.45, -0.7, 1.34, -0.75)],
    ['stone', buildBlock(0.45, 0.22, 0.4, 0.55, 1.34, -0.65)],
    ['stone', buildPillar(0.12, 0.14, 0.55, 1.56, -0.65, 8)],
    ['glass', buildBlock(2.1, 0.62, 0.06, -0.1, 0.1, 0.31)],
    ['glass', buildBlock(0.5, 0.7, 0.08, 0.95, 0.05, 0.32)],
    ['roof', buildBlock(2.7, 0.07, 0.42, 0, 0.8, 0.5)],
    ['trim', buildBlock(1.4, 0.36, 0.08, -0.2, 0.86, 0.36)],
    ['body', buildBlock(1.0, 0.14, 0.1, -0.2, 0.97, 0.38)],
    ['stone', buildBlock(1.4, 0.05, 0.05, 0, 0.05, 0.6)]
  ]
  for (const x of [-1.15, -0.62, -0.1, 0.42]) {
    parts.push(['trim', buildBlock(0.05, 0.62, 0.08, x, 0.1, 0.32)])
  }
  for (const x of [-1.3, 1.3]) {
    parts.push(['trim', buildBlock(0.06, 0.75, 0.06, x, 0.05, 0.68)])
  }
  for (const x of [-1.25, 1.25]) {
    parts.push(
      ['stone', buildPillar(0.03, 1.0, x, 0.05, 1.25, 6)],
      ['trim', buildBlock(0.24, 0.06, 0.1, x, 1.03, 1.2)]
    )
  }
  for (const x of [-0.8, -0.3, 0.2, 0.7]) {
    parts.push(['trim', buildBlock(0.04, 0.01, 0.6, x, 0.05, 1.05)])
  }
  parts.push(
    ['wood', buildBlock(0.2, 0.18, 0.28, 0.45, 0.06, 0.86)],
    ['stone', buildBlock(0.2, 0.04, 0.28, 0.45, 0.24, 0.86)]
  )
  parts.push(...FORECOURT_BUILDERS[forecourt]())
  return parts
}

function buildCar(x: number): BuildingPart[] {
  return [
    ['body', buildBlock(0.38, 0.26, 0.58, x, 0.06, 1.05)],
    ['glass', buildBlock(0.3, 0.12, 0.3, x, 0.32, 1.02)]
  ]
}

function buildMarketStall(): BuildingPart[] {
  return [
    ['wood', buildBlock(0.8, 0.26, 0.3, -0.55, 0.05, 1.05)],
    ['trim', buildBlock(0.04, 0.7, 0.04, -0.92, 0.05, 1.05)],
    ['trim', buildBlock(0.04, 0.7, 0.04, -0.18, 0.05, 1.05)],
    ['body', buildBlock(0.9, 0.06, 0.5, -0.55, 0.75, 1.05)],
    ['foliage', buildBlock(0.3, 0.08, 0.22, -0.74, 0.31, 1.05)],
    ['roof', buildBlock(0.3, 0.08, 0.22, -0.36, 0.31, 1.05)]
  ]
}
