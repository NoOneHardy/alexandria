import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBarrel} from './build-barrel'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildGableRoof} from './build-gable-roof'
import {buildLog} from './build-log'
import {buildPillar} from './build-pillar'
import {buildWindow} from './build-window'

const WALL_SIDE_BUILDERS = {
  woodpile: buildWoodpile,
  barrels: buildBarrels,
  bushes: buildBushes
}

export function buildHut(
  besideWall: keyof typeof WALL_SIDE_BUILDERS
): BuildingPart[] {
  return [
    ['stone', buildBlock(1.6, 0.1, 1.4)],
    ['body', buildBlock(1.3, 0.85, 1.1, 0, 0.1)],
    ['wood', buildBlock(0.08, 0.85, 0.08, -0.62, 0.1, 0.52)],
    ['wood', buildBlock(0.08, 0.85, 0.08, 0.62, 0.1, 0.52)],
    ['roof', buildGableRoof(1.6, 0.6, 1.5, 0, 0.95, 0)],
    ['stone', buildPillar(0.07, 0.6, 0.35, 1.05, -0.25, 6)],
    ['stone', buildPillar(0.1, 0.06, 0.35, 1.65, -0.25, 6)],
    ...buildDoor(FACING.front, 0.32, 0.58, -0.25, 0.1, 0.55),
    ...buildWindow(FACING.front, 0.28, 0.26, 0.3, 0.45, 0.55),
    ...buildWindow(FACING.right, 0.28, 0.26, 0.65, 0.45, 0),
    ['stone', buildBlock(0.36, 0.05, 0.25, -0.25, 0, 0.75)],
    ...WALL_SIDE_BUILDERS[besideWall]()
  ]
}

function buildWoodpile(): BuildingPart[] {
  return [
    ['wood', buildLog(-0.74, 0.07)],
    ['wood', buildLog(-0.88, 0.07)],
    ['wood', buildLog(-1.02, 0.07)],
    ['wood', buildLog(-0.81, 0.2)],
    ['wood', buildLog(-0.95, 0.2)]
  ]
}

function buildBarrels(): BuildingPart[] {
  return [...buildBarrel(-0.98, 0, -0.22), ...buildBarrel(-0.98, 0, 0.16)]
}

function buildBushes(): BuildingPart[] {
  return [
    ['foliage', buildBlock(0.3, 0.5, 0.3, -0.98, 0, -0.35)],
    ['foliage', buildBlock(0.3, 0.36, 0.3, -0.98)],
    ['foliage', buildBlock(0.3, 0.44, 0.3, -0.98, 0, 0.32)]
  ]
}
