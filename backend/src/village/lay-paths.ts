import type {PathSegment} from '@alexandria/common/path-segment-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {BRICKYARD_ENTRANCE} from './brickyard-entrance.ts'
import type {VillageCell} from './models/village-cell.ts'
import {placeCell} from './place-cell.ts'

// Each Neighbourhood's path runs down its column to the front row, along the
// front row to the centre, and from there to the Brickyard. Paths that meet
// share their segments, so the Village gets one tree of paths.
export function layPaths(cells: VillageCell[]): PathSegment[] {
  const segments = new Map<string, PathSegment>()
  for (const cell of cells) {
    let current: VillageCell | null = cell
    while (current !== null) {
      const next = stepTowardsBrickyard(current)
      const from = placeCell(current)
      const to = next === null ? BRICKYARD_ENTRANCE : placeCell(next)
      const key = `${formatPositionKey(from)}>${formatPositionKey(to)}`
      if (segments.has(key)) break
      segments.set(key, {from, to})
      current = next
    }
  }
  return [...segments.values()]
}

function stepTowardsBrickyard({x, z}: VillageCell): VillageCell | null {
  if (z > 0) return {x, z: z - 1}
  if (x !== 0) return {x: x - Math.sign(x), z}
  return null
}

function formatPositionKey({x, z}: VillagePosition): string {
  return `${String(x)},${String(z)}`
}
