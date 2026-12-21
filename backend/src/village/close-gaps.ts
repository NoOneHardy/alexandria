import {findClosestRoom} from './find-closest-room.ts'
import {sumLocations} from './sum-locations.ts'

// Neighbourhoods of different sizes compare by the average of their locations,
// or a large one would count as further out than a small one behind it. Every
// move lowers the sum of all locations, so this ends.
export function closeGaps(
  locationsByProblem: ReadonlyMap<string, number[]>
): Map<string, number[]> {
  const settled = new Map(locationsByProblem)
  const measureDistance = (locations: number[]) =>
    sumLocations(locations) / locations.length
  const moveFurthestCloser = () =>
    [...settled]
      .sort(([, a], [, b]) => measureDistance(b) - measureDistance(a))
      .some(([problemId, locations]) => {
        const others = [...settled].filter(([other]) => other !== problemId)
        const taken = new Set(others.flatMap(([, owned]) => owned))
        const room = findClosestRoom(locations, taken)
        if (room === locations) return false
        settled.set(problemId, room)
        return true
      })
  let hasMoved = true
  while (hasMoved) hasMoved = moveFurthestCloser()
  return settled
}
