import type {VillageCell} from './models/village-cell.ts'

export function includesCell(
  cells: VillageCell[],
  {x, z}: VillageCell
): boolean {
  return cells.some((cell) => cell.x === x && cell.z === z)
}
