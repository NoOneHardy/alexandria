import {PLOTS_PER_CELL} from './plots-per-cell.ts'

export function countCellsNeeded(buildingCount: number): number {
  return Math.ceil(buildingCount / PLOTS_PER_CELL)
}
