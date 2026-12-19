import type {VillageCell} from './models/village-cell.ts'

// The inverse of findSpiralCell: rings 1 to r - 1 and the centre hold
// 2r² - r cells together.
export function findSpiralLocation({x, z}: VillageCell): number {
  const ring = Math.max(Math.abs(x), z)
  if (ring === 0) return 0
  const start = 2 * ring ** 2 - ring
  if (x === ring) return start + z
  if (z === ring) return start + 2 * ring - x
  return start + 4 * ring - z
}
