import {findSpiralCell} from './find-spiral-cell.ts'
import {findSpiralLocation} from './find-spiral-location.ts'
import {sumLocations} from './sum-locations.ts'

// Returns the same array if the Neighbourhood's own ground is free and no other
// room is closer.
export function findClosestRoom(
  locations: number[],
  taken: ReadonlySet<number>
): number[] {
  const cells = locations.map(findSpiralCell)
  let closest = locations.some((location) => taken.has(location))
    ? null
    : locations
  // Every room is found through its innermost location, and none that starts
  // there adds up to less than the locations that follow it.
  const sumOfSteps = (cells.length * (cells.length - 1)) / 2
  for (
    let innermost = 0;
    closest === null ||
    innermost * cells.length + sumOfSteps < sumLocations(closest);
    innermost += 1
  ) {
    if (taken.has(innermost)) continue
    const target = findSpiralCell(innermost)
    for (const anchor of cells) {
      const moved = cells.map(({x, z}) => ({
        x: x + target.x - anchor.x,
        z: z + target.z - anchor.z
      }))
      if (moved.some(({z}) => z < 0)) continue
      const room = moved.map(findSpiralLocation)
      if (room.some((location) => taken.has(location))) continue
      if (closest === null || sumLocations(room) < sumLocations(closest)) {
        closest = room
      }
    }
  }
  return closest
}
