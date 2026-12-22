import type {ModelPart} from '../models/model-part'

export function placeParts(
  parts: ModelPart[],
  angle: number,
  x: number,
  y: number,
  z: number
): ModelPart[] {
  return parts.map(([slot, geometry]) => [
    slot,
    geometry.rotateY(angle).translate(x, y, z)
  ])
}
