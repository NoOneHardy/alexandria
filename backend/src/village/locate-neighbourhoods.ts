import {closeGaps} from './close-gaps.ts'
import {countCellsNeeded} from './count-cells-needed.ts'
import {findClosestRoom} from './find-closest-room.ts'
import {findFreeNumber} from './find-free-number.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {findSpiralLocation} from './find-spiral-location.ts'
import {giveUpSpareCells} from './give-up-spare-cells.ts'
import {listCellsBeside} from './list-cells-beside.ts'
import type {NeighbourhoodPlots} from './models/neighbourhood-plots.ts'
import type {VillageNeighbourhoodCell} from './tables/village-neighbourhood-cells.table.ts'
import {wrapsGround} from './wraps-ground.ts'

// The locations of each Neighbourhood's cells by its Problem, in the order of
// their cell numbers.
type CellLocations = Map<string, number[]>

// Spare ground is given up first, so that it can be taken again. Crowded
// Neighbourhoods grow before new ones arrive, so an arrival doesn't take a cell
// that one of them needs. New ones arrive in the order they are listed in, and
// the gaps left after that close last.
export function locateNeighbourhoods(
  neighbourhoods: NeighbourhoodPlots[],
  cells: VillageNeighbourhoodCell[]
): {
  locationsByProblem: CellLocations
  slotsByIdea: Map<string, number>
} {
  const locationsBefore = groupLocations(cells)
  const shrunk = neighbourhoods.map(({problemId, slotsByIdea}) => ({
    problemId,
    ...giveUpSpareCells({
      slotsByIdea,
      locations: locationsBefore.get(problemId) ?? []
    })
  }))
  const settled = shrunk.filter(({locations}) => locations.length > 0)
  const arriving = shrunk.filter(({locations}) => locations.length === 0)
  const locationsByProblem: CellLocations = new Map(
    settled.map(({problemId, locations}) => [problemId, locations])
  )
  const buildingCounts = new Map(
    shrunk.map(({problemId, slotsByIdea}) => [problemId, slotsByIdea.size])
  )
  for (const {problemId, slotsByIdea} of [...settled, ...arriving]) {
    if (!locationsByProblem.has(problemId)) {
      const taken = collectTakenLocations(locationsByProblem)
      locationsByProblem.set(problemId, [
        findFreeNumber((location) => taken.has(location))
      ])
    }
    const cellCount = countCellsNeeded(slotsByIdea.size)
    while ((locationsByProblem.get(problemId)?.length ?? 0) < cellCount) {
      claimCellBeside(problemId, locationsByProblem, buildingCounts)
    }
  }
  return {
    locationsByProblem: closeGaps(locationsByProblem),
    slotsByIdea: new Map(shrunk.flatMap(({slotsByIdea}) => [...slotsByIdea]))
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
  const canClaim = (location: number) => !wrapsGround([...locations, location])
  const taken = collectTakenLocations(locationsByProblem)
  const free = beside.find(
    (location) => !taken.has(location) && canClaim(location)
  )
  if (free !== undefined) {
    locationsByProblem.set(problemId, [...locations, free])
    return
  }

  const countBuildings = (neighbour: string) =>
    buildingCounts.get(neighbour) ?? 0
  const [smallest] = [...locationsByProblem]
    .filter(([neighbour]) => neighbour !== problemId)
    .flatMap(([neighbour, neighbourLocations]) => {
      const claimed = beside.find(
        (location) =>
          neighbourLocations.includes(location) && canClaim(location)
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

function listLocationsBeside(locations: number[]): number[] {
  const beside = locations
    .map(findSpiralCell)
    .flatMap(listCellsBeside)
    .filter(({z}) => z >= 0)
    .map(findSpiralLocation)
  return [...new Set(beside)]
    .filter((location) => !locations.includes(location))
    .sort((a, b) => a - b)
}
