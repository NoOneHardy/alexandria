import {listCellsBeside} from './list-cells-beside.ts'
import type {VillageCell} from './models/village-cell.ts'

export function countReachableCells(
  start: VillageCell,
  canEnter: (cell: VillageCell) => boolean
): number {
  const reached = [start]
  const keys = new Set([formatCellKey(start)])
  // The loop also walks the cells it pushes while it runs.
  for (const cell of reached) {
    for (const next of listCellsBeside(cell)) {
      if (keys.has(formatCellKey(next)) || !canEnter(next)) continue
      keys.add(formatCellKey(next))
      reached.push(next)
    }
  }
  return reached.length
}

function formatCellKey({x, z}: VillageCell): string {
  return `${String(x)},${String(z)}`
}
