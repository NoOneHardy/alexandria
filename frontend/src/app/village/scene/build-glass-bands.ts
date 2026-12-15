import type {BuildingPart} from '../models/building-part'
import {buildBlock} from './build-block'

// Ribbon windows around a tower, as glass bands a little proud of its walls.
export function buildGlassBands(
  width: number,
  depth: number,
  from: number,
  to: number,
  storey: number,
  x: number,
  z: number
): BuildingPart[] {
  const bands: BuildingPart[] = []
  for (let y = from + storey * 0.35; y + storey * 0.4 <= to; y += storey) {
    bands.push([
      'glass',
      buildBlock(width + 0.04, storey * 0.4, depth + 0.04, x, y, z)
    ])
  }
  return bands
}
