import type {BuildingPart} from '../models/building-part'
import {buildPillar} from './build-pillar'

export function buildBarrel(x: number, y: number, z: number): BuildingPart[] {
  return [
    ['wood', buildPillar(0.15, 0.4, x, y, z)],
    ['trim', buildPillar(0.16, 0.04, x, y + 0.18, z)]
  ]
}
