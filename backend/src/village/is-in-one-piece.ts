import {countReachableCells} from './count-reachable-cells.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {includesCell} from './includes-cell.ts'

export function isInOnePiece(locations: number[]): boolean {
  const cells = locations.map(findSpiralCell)
  const [start] = cells
  if (start === undefined) return true
  const reachableCount = countReachableCells(start, (cell) =>
    includesCell(cells, cell)
  )
  return reachableCount === cells.length
}
