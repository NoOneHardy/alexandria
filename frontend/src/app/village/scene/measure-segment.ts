import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'

export function measureSegment({from, to}: PathSegment): {
  length: number
  direction: VillagePosition
} {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  return {
    length,
    direction: {x: (to.x - from.x) / length, z: (to.z - from.z) / length}
  }
}
