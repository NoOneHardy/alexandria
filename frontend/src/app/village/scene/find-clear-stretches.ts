import type {Building} from '@alexandria/common/building-schema'
import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {HALF_PLOT} from './half-plot'
import {measureSegment} from './measure-segment'

// Buildings stand up to the middle of a road that runs between their Plots, so
// only parts of a road are free. A stretch ends exactly where the road does
// unless a Building blocks it there.
export function findClearStretches(
  segment: PathSegment,
  buildings: Building[],
  roadWidth: number,
  shortestLength: number
): PathSegment[] {
  const {from, to} = segment
  const {length, direction} = measureSegment(segment)
  const locateAt = (distance: number): VillagePosition => {
    if (distance <= 0) return from
    if (distance >= length) return to
    return {
      x: from.x + direction.x * distance,
      z: from.z + direction.z * distance
    }
  }

  const blockedDistances = buildings
    .map(({position}) => ({x: position.x - from.x, z: position.z - from.z}))
    .filter(
      ({x, z}) =>
        Math.abs(z * direction.x - x * direction.z) < HALF_PLOT + roadWidth / 2
    )
    .map(({x, z}) => x * direction.x + z * direction.z)
    .sort((a, b) => a - b)

  const stretches: PathSegment[] = []
  let start = 0
  for (const blocked of [...blockedDistances, length + HALF_PLOT]) {
    const end = Math.min(blocked - HALF_PLOT, length)
    if (end - start >= shortestLength) {
      stretches.push({from: locateAt(start), to: locateAt(end)})
    }
    start = Math.max(start, blocked + HALF_PLOT)
  }
  return stretches
}
