import type {PathSegment} from '@alexandria/common/path-segment-schema'
import {BoxGeometry, type BufferGeometry} from 'three'

// Raised a little above the ground so the two never flicker into each other.
const PATH_HEIGHT = 0.04

// Each strip reaches half its width past both ends, so segments that meet at
// a corner join without a gap.
export function buildPath(
  {from, to}: PathSegment,
  width: number
): BufferGeometry {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  return new BoxGeometry(length + width, PATH_HEIGHT, width)
    .rotateY(-Math.atan2(to.z - from.z, to.x - from.x))
    .translate((from.x + to.x) / 2, PATH_HEIGHT / 2, (from.z + to.z) / 2)
}
