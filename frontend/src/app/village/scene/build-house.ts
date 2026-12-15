import type {BuildingPart} from '../models/building-part'
import {FACING} from './facing'
import {buildBlock} from './build-block'
import {buildDoor} from './build-door'
import {buildGableRoof} from './build-gable-roof'
import {buildWindow} from './build-window'

export function buildHouse(): BuildingPart[] {
  const parts: BuildingPart[] = [
    ['stone', buildBlock(2.2, 0.14, 1.9)],
    ['body', buildBlock(1.9, 1.6, 1.5, 0, 0.14)],
    ['trim', buildBlock(1.96, 0.08, 1.56, 0, 0.9)],
    ['roof', buildGableRoof(1.95, 0.85, 2.15, 0, 1.74, 0)],
    ['stone', buildBlock(0.28, 1.0, 0.28, 0.55, 2.0, -0.35)],
    ['stone', buildBlock(0.34, 0.08, 0.34, 0.55, 3.0, -0.35)],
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
    ['wood', buildBlock(0.66, 0.04, 0.04, 0.6, 0.2, 1.27)],
    ['foliage', buildBlock(0.5, 0.3, 0.25, -0.62, 0.14, 1.0)],
    ['foliage', buildBlock(0.5, 0.3, 0.25, 0.62, 0.14, 1.0)]
  )
  return parts
}
