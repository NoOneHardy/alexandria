import {MAX_BUILDING_TURN_RADIANS} from './max-building-turn-radians'

// How far a footprint reaches from the middle of its Plot, along either axis,
// once its Building turns as far as it can.
export function measureTurnedReach(
  halfWidth: number,
  halfDepth: number
): number {
  const cos = Math.cos(MAX_BUILDING_TURN_RADIANS)
  const sin = Math.sin(MAX_BUILDING_TURN_RADIANS)
  return Math.max(
    halfWidth * cos + halfDepth * sin,
    halfWidth * sin + halfDepth * cos
  )
}
