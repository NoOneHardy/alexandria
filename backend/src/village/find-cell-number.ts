import {PLOTS_PER_CELL} from './plots-per-cell.ts'

export function findCellNumber(slot: number): number {
  return Math.floor(slot / PLOTS_PER_CELL)
}
