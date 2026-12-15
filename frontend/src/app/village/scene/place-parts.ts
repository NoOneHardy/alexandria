import type {BuildingPart} from '../models/building-part'

export function placeParts(
  parts: BuildingPart[],
  angle: number,
  x: number,
  y: number,
  z: number
): BuildingPart[] {
  return parts.map(([slot, geometry]) => [
    slot,
    geometry.rotateY(angle).translate(x, y, z)
  ])
}
