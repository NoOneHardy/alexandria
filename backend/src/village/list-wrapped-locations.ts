import {findSpiralLocation} from './find-spiral-location.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import type {VillageCell} from './models/village-cell.ts'

// Walks in from outside the Neighbourhood: the cells it can't reach without
// crossing the Neighbourhood are wrapped. The side facing the Brickyard is
// open, so nothing on the front row is ever wrapped.
export function listWrappedLocations(locations: number[]): number[] {
  const cells = locations.map(findSpiralCell)
  const xs = cells.map(({x}) => x)
  const zs = cells.map(({z}) => z)
  const left = Math.min(...xs) - 1
  const right = Math.max(...xs) + 1
  const front = Math.min(...zs) - 1
  const back = Math.max(...zs) + 1

  const crossed = new Set(cells.map(formatCellKey))
  const reached: VillageCell[] = [{x: left, z: front}]
  // The loop also walks the cells it pushes while it runs.
  for (const {x, z} of reached) {
    for (const next of [
      {x: x + 1, z},
      {x: x - 1, z},
      {x, z: z + 1},
      {x, z: z - 1}
    ]) {
      const outOfBounds =
        next.x < left || next.x > right || next.z < front || next.z > back
      if (outOfBounds || crossed.has(formatCellKey(next))) continue
      crossed.add(formatCellKey(next))
      reached.push(next)
    }
  }

  const wrapped: number[] = []
  for (let x = left; x <= right; x += 1) {
    for (let z = front; z <= back; z += 1) {
      if (!crossed.has(formatCellKey({x, z}))) {
        wrapped.push(findSpiralLocation({x, z}))
      }
    }
  }
  return wrapped.sort((a, b) => a - b)
}

function formatCellKey({x, z}: VillageCell): string {
  return `${String(x)},${String(z)}`
}
