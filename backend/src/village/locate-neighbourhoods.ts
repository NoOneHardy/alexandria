import {findFreeNumber} from './find-free-number.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {findSpiralLocation} from './find-spiral-location.ts'
import {listWrappedLocations} from './list-wrapped-locations.ts'
import type {NeighbourhoodSize} from './models/neighbourhood-size.ts'
import type {VillageNeighbourhoodCell} from './tables/village-neighbourhood-cells.table.ts'

// The locations of each Neighbourhood's cells by its Problem, in the order of
// their cell numbers.
type CellLocations = Map<string, number[]>

// Crowded Neighbourhoods grow before new ones arrive, so an arrival doesn't
// take a cell that one of them needs. New ones arrive in the order of sizes.
export function locateNeighbourhoods(
  sizes: NeighbourhoodSize[],
  cells: VillageNeighbourhoodCell[]
): {
  locationsByProblem: CellLocations
  changedCells: VillageNeighbourhoodCell[]
} {
  const locationsByProblem = groupLocations(cells)
  const buildingCounts = new Map(
    sizes.map(({problemId, buildingCount}) => [problemId, buildingCount])
  )
  const settled = sizes.filter(({problemId}) =>
    locationsByProblem.has(problemId)
  )
  const arriving = sizes.filter(
    ({problemId}) => !locationsByProblem.has(problemId)
  )
  for (const {problemId, cellCount} of [...settled, ...arriving]) {
    if (!locationsByProblem.has(problemId)) {
      const taken = collectTakenLocations(locationsByProblem)
      locationsByProblem.set(problemId, [findFreeNumber(taken)])
    }
    while ((locationsByProblem.get(problemId)?.length ?? 0) < cellCount) {
      claimCellBeside(problemId, locationsByProblem, buildingCounts)
      claimWrappedCells(problemId, locationsByProblem)
    }
  }
  return {
    locationsByProblem,
    changedCells: listChangedCells(cells, locationsByProblem)
  }
}

function groupLocations(cells: VillageNeighbourhoodCell[]): CellLocations {
  const locationsByProblem: CellLocations = new Map()
  for (const {problemId, location} of cells.toSorted(
    (a, b) => a.cellNumber - b.cellNumber
  )) {
    locationsByProblem.set(problemId, [
      ...(locationsByProblem.get(problemId) ?? []),
      location
    ])
  }
  return locationsByProblem
}

function claimCellBeside(
  problemId: string,
  locationsByProblem: CellLocations,
  buildingCounts: Map<string, number>
): void {
  const locations = locationsByProblem.get(problemId) ?? []
  const beside = listLocationsBeside(locations)
  const taken = collectTakenLocations(locationsByProblem)
  const free = beside.find((location) => !taken.has(location))
  if (free !== undefined) {
    locationsByProblem.set(problemId, [...locations, free])
    return
  }

  const countBuildings = (neighbour: string) =>
    buildingCounts.get(neighbour) ?? 0
  const [smallest] = [...locationsByProblem]
    .filter(([neighbour]) => neighbour !== problemId)
    .flatMap(([neighbour, neighbourLocations]) => {
      const claimed = beside.find((location) =>
        neighbourLocations.includes(location)
      )
      return claimed === undefined ? [] : {neighbour, claimed}
    })
    .sort(
      (a, b) =>
        countBuildings(a.neighbour) - countBuildings(b.neighbour) ||
        a.claimed - b.claimed
    )
  if (smallest === undefined) {
    throw new Error(`Neighbourhood ${problemId} has neither room nor neighbour`)
  }
  locationsByProblem.set(problemId, [...locations, smallest.claimed])
  moveAway(smallest.neighbour, locationsByProblem)
}

// Free wrapped cells are claimed as well, or the next new Neighbourhood would
// be placed in one.
function claimWrappedCells(
  problemId: string,
  locationsByProblem: CellLocations
): void {
  const locations = locationsByProblem.get(problemId) ?? []
  const wrapped = listWrappedLocations(locations)
  if (wrapped.length === 0) return
  const wrappedNeighbours = [...locationsByProblem]
    .filter(([, owned]) => owned.some((location) => wrapped.includes(location)))
    .map(([neighbour]) => neighbour)
  locationsByProblem.set(problemId, [...locations, ...wrapped])
  for (const neighbour of wrappedNeighbours) {
    moveAway(neighbour, locationsByProblem)
  }
}

function moveAway(problemId: string, locationsByProblem: CellLocations): void {
  const locations = locationsByProblem.get(problemId) ?? []
  locationsByProblem.delete(problemId)
  locationsByProblem.set(
    problemId,
    findClosestRoom(locations, collectTakenLocations(locationsByProblem))
  )
}

function collectTakenLocations(locationsByProblem: CellLocations): Set<number> {
  return new Set([...locationsByProblem.values()].flat())
}

// The Neighbourhood may fit the closest free location in several ways, depending
// on which of its cells goes there. The rest then decides, so it doesn't reach
// further out than it has to.
function findClosestRoom(
  locations: number[],
  taken: ReadonlySet<number>
): number[] {
  const cells = locations.map(findSpiralCell)
  const sumLocations = (moved: number[]) =>
    moved.reduce((sum, location) => sum + location, 0)
  for (let closest = 0; ; closest += 1) {
    const target = findSpiralCell(closest)
    const [room] = cells
      .map((anchor) =>
        cells.map(({x, z}) => ({
          x: x + target.x - anchor.x,
          z: z + target.z - anchor.z
        }))
      )
      .filter((moved) => moved.every(({z}) => z >= 0))
      .map((moved) => moved.map(findSpiralLocation))
      .filter((moved) => !moved.some((location) => taken.has(location)))
      .sort((a, b) => sumLocations(a) - sumLocations(b))
    if (room !== undefined) return room
  }
}

function listLocationsBeside(locations: number[]): number[] {
  const beside = locations
    .map(findSpiralCell)
    .flatMap(({x, z}) => [
      {x: x + 1, z},
      {x: x - 1, z},
      {x, z: z + 1},
      {x, z: z - 1}
    ])
    .filter(({z}) => z >= 0)
    .map(findSpiralLocation)
  return [...new Set(beside)]
    .filter((location) => !locations.includes(location))
    .sort((a, b) => a - b)
}

function listChangedCells(
  cells: VillageNeighbourhoodCell[],
  locationsByProblem: CellLocations
): VillageNeighbourhoodCell[] {
  const locationsBefore = groupLocations(cells)
  return [...locationsByProblem]
    .filter(
      ([problemId, locations]) =>
        locations.join() !== locationsBefore.get(problemId)?.join()
    )
    .flatMap(([problemId, locations]) =>
      locations.map((location, cellNumber) => ({
        problemId,
        cellNumber,
        location
      }))
    )
}
