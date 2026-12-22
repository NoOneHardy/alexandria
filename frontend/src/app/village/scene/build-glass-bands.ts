import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'

export function buildGlassBands(
  width: number,
  depth: number,
  from: number,
  to: number,
  storey: number,
  x: number,
  z: number
): ModelPart[] {
  const bands: ModelPart[] = []
  for (let y = from + storey * 0.35; y + storey * 0.4 <= to; y += storey) {
    bands.push([
      'glass',
      buildBlock(width + 0.04, storey * 0.4, depth + 0.04, x, y, z)
    ])
  }
  return bands
}
