import {countReachableCells} from './count-reachable-cells.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {includesCell} from './includes-cell.ts'

// Walks round the Neighbourhood from outside: a cell it can't reach without
// crossing the Neighbourhood is wrapped. The side facing the Brickyard is
// open, so nothing on the front row is ever wrapped.
export function wrapsGround(locations: number[]): boolean {
  const cells = locations.map(findSpiralCell)
  const xs = cells.map(({x}) => x)
  const zs = cells.map(({z}) => z)
  const left = Math.min(...xs) - 1
  const right = Math.max(...xs) + 1
  const front = Math.min(...zs) - 1
  const back = Math.max(...zs) + 1

  const openCount = countReachableCells(
    {x: left, z: front},
    (cell) =>
      cell.x >= left &&
      cell.x <= right &&
      cell.z >= front &&
      cell.z <= back &&
      !includesCell(cells, cell)
  )
  const groundCount = (right - left + 1) * (back - front + 1) - cells.length
  return openCount < groundCount
}
