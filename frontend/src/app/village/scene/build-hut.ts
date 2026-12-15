import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildGableRoof} from './build-gable-roof'
import {buildLog} from './build-log'
import {buildPillar} from './build-pillar'
import {buildWindow} from './build-window'

export function buildHut(): BuildingPart[] {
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
    ...[-0.74, -0.88, -1.02].map((x): BuildingPart => [
      'wood',
      buildLog(x, 0.07)
    ]),
    ...[-0.81, -0.95].map((x): BuildingPart => ['wood', buildLog(x, 0.2)]),
    ['stone', buildBlock(0.36, 0.05, 0.25, -0.25, 0, 0.75)]
  ]
}
