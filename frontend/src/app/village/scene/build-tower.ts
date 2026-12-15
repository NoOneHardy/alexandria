import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'
import {buildGlassBands} from './build-glass-bands'

export function buildTower(
  x: number,
  z: number,
  base: number,
  top: number,
  width: number,
  storey: number
): BuildingPart[] {
  return [
    ['body', buildBlock(width, top - base, width, x, base, z)],
    ...buildGlassBands(width, width, base, top, storey, x, z),
    ['trim', buildBlock(width + 0.1, 0.1, width + 0.1, x, top, z)]
  ]
}
