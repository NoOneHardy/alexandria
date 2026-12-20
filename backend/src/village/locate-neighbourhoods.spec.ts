import {beforeAll, describe, expect, it} from 'vitest'
import {findSpiralCell} from './find-spiral-cell.ts'
import {findSpiralLocation} from './find-spiral-location.ts'
import {locateNeighbourhoods} from './locate-neighbourhoods.ts'
import type {NeighbourhoodSize} from './models/neighbourhood-size.ts'
import type {VillageCell} from './models/village-cell.ts'
import type {VillageNeighbourhoodCell} from './tables/village-neighbourhood-cells.table.ts'

const VILLAGES = 120
const READS_PER_VILLAGE = 25
const SEED = 7

type Cells = Map<string, VillageCell[]>

interface VillageRead {
  sizes: NeighbourhoodSize[]
  before: Cells
  after: Cells
  stored: VillageNeighbourhoodCell[]
}

let reads: VillageRead[]

beforeAll(() => {
  reads = readGeneratedVillages()
})

describe('placing Neighbourhoods in generated Villages', () => {
  it('moves Neighbourhoods of one and of several cells, so the rules below are put to the test', () => {
    const moved = reads.flatMap((read) => listMoved(read))

    expect(moved.filter(({from}) => from.length === 1).length).toBeGreaterThan(
      100
    )
    expect(moved.filter(({from}) => from.length > 1).length).toBeGreaterThan(
      100
    )
  })

  it('gives each cell to one Neighbourhood at most', () => {
    const broken = reads.find(({after}) => {
      const keys = [...after.values()].flat().map(formatKey)
      return new Set(keys).size !== keys.length
    })

    expect(broken).toBeUndefined()
  })

  it('gives every Neighbourhood the cells it needs', () => {
    const broken = reads.find(({sizes, after}) =>
      sizes.some(
        ({problemId, cellCount}) =>
          (after.get(problemId)?.length ?? 0) < cellCount
      )
    )

    expect(broken).toBeUndefined()
  })

  it('keeps every Neighbourhood in one piece', () => {
    const broken = reads.find(({after}) =>
      [...after.values()].some((cells) => {
        const own = new Set(cells.map(formatKey))
        return (
          walk(cells[0], (cell) => own.has(formatKey(cell))).size !== own.size
        )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('moves a Neighbourhood as a whole', () => {
    const broken = reads
      .flatMap((read) => listMoved(read))
      .find(
        ({from, to}) =>
          formatShape(from) !== formatShape(to.slice(0, from.length))
      )

    expect(broken).toBeUndefined()
  })

  it('moves a Neighbourhood to the closest room that holds it', () => {
    // With several moves in one read, a later one may free a closer room, and a
    // Neighbourhood that also grew may have moved in its larger shape.
    const broken = reads
      .filter((read) => listMoved(read).length === 1)
      .find((read) =>
        listMoved(read).some(
          ({problemId, from, to}) =>
            from.length === to.length &&
            listRooms(from, read.after, problemId).some((room) =>
              isCloser(room, to)
            )
        )
      )

    expect(broken).toBeUndefined()
  })

  it('leaves no Neighbourhood wrapped by another', () => {
    const broken = reads.find(({after}) =>
      [...after].some(([problemId, cells]) => {
        const wall = new Set(cells.map(formatKey))
        // A Neighbourhood can only wrap cells within its own bounds.
        const left = Math.min(...cells.map(({x}) => x)) - 1
        const right = Math.max(...cells.map(({x}) => x)) + 1
        const front = -1
        const back = Math.max(...cells.map(({z}) => z)) + 1
        const isWithinBounds = ({x, z}: VillageCell) =>
          x >= left && x <= right && z >= front && z <= back
        const open = walk(
          {x: left, z: front},
          (cell) => isWithinBounds(cell) && !wall.has(formatKey(cell))
        )
        return [...after]
          .filter(([other]) => other !== problemId)
          .some(([, others]) =>
            others.some(
              (cell) => isWithinBounds(cell) && !open.has(formatKey(cell))
            )
          )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('changes nothing on a repeated read', () => {
    const broken = reads.find(
      ({sizes, stored}) =>
        locateNeighbourhoods(sizes, stored).changedCells.length > 0
    )

    expect(broken).toBeUndefined()
  })
})

function readGeneratedVillages(): VillageRead[] {
  const pick = createPicker(SEED)
  return Array.from({length: VILLAGES}).flatMap(() => {
    const cellCounts = Array.from({length: 3 + pick(10)}, () => 0)
    // A Neighbourhood wraps another only once it is much larger.
    const oneDominates = pick(2) === 0
    let stored: VillageNeighbourhoodCell[] = []
    return Array.from({length: READS_PER_VILLAGE}, (): VillageRead => {
      const grower = oneDominates && pick(4) > 0 ? 0 : pick(cellCounts.length)
      cellCounts[grower] = (cellCounts[grower] ?? 0) + 1
      const severalGrow = pick(3) === 0
      const sizes = cellCounts.flatMap((count, index) => {
        const cellCount = severalGrow && pick(4) === 0 ? count + 1 : count
        cellCounts[index] = cellCount
        // One in eight has lost all its Ideas, so it keeps its cells unused.
        if (cellCount === 0 || pick(8) === 0) return []
        return {
          problemId: `problem-${String(index)}`,
          cellCount,
          buildingCount: 1 + pick(16 * cellCount)
        }
      })
      const before = groupCells(stored)
      const {changedCells} = locateNeighbourhoods(sizes, stored)
      const changed = new Set(changedCells.map(({problemId}) => problemId))
      stored = [
        ...stored.filter(({problemId}) => !changed.has(problemId)),
        ...changedCells
      ]
      return {sizes, before, after: groupCells(stored), stored}
    })
  })
}

// A linear congruential generator: the same seed gives the same Villages, so a
// failure repeats.
function createPicker(seed: number): (choices: number) => number {
  let state = seed
  return (choices) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648
    return Math.floor(state / 65_536) % choices
  }
}

function groupCells(stored: VillageNeighbourhoodCell[]): Cells {
  const cells: Cells = new Map()
  for (const {problemId, location} of stored.toSorted(
    (a, b) => a.cellNumber - b.cellNumber
  )) {
    cells.set(problemId, [
      ...(cells.get(problemId) ?? []),
      findSpiralCell(location)
    ])
  }
  return cells
}

function listMoved({
  before,
  after
}: VillageRead): {problemId: string; from: VillageCell[]; to: VillageCell[]}[] {
  return [...before].flatMap(([problemId, from]) => {
    const to = after.get(problemId) ?? []
    const kept = to.slice(0, from.length).map(formatKey).join(' ')
    return kept === from.map(formatKey).join(' ') ? [] : {problemId, from, to}
  })
}

function listRooms(
  shape: VillageCell[],
  cells: Cells,
  problemId: string
): VillageCell[][] {
  const taken = new Set(
    [...cells]
      .filter(([other]) => other !== problemId)
      .flatMap(([, others]) => others.map(formatKey))
  )
  const reach = measureReach(cells)
  const steps = Array.from({length: 4 * reach + 1}, (_, i) => i - 2 * reach)
  return steps
    .flatMap((right) =>
      steps.map((back) => shape.map(({x, z}) => ({x: x + right, z: z + back})))
    )
    .filter((room) =>
      room.every((cell) => cell.z >= 0 && !taken.has(formatKey(cell)))
    )
}

// The closest cell decides, and between rooms that share it the rest does.
function isCloser(room: VillageCell[], other: VillageCell[]): boolean {
  const locations = room.map(findSpiralLocation)
  const otherLocations = other.map(findSpiralLocation)
  const difference = Math.min(...locations) - Math.min(...otherLocations)
  return (
    difference < 0 || (difference === 0 && sum(locations) < sum(otherLocations))
  )
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function findRing({x, z}: VillageCell): number {
  return Math.max(Math.abs(x), z)
}

function measureReach(cells: Cells): number {
  return Math.max(...[...cells.values()].flat().map(findRing))
}

function walk(
  start: VillageCell | undefined,
  canEnter: (cell: VillageCell) => boolean
): Set<string> {
  const entered = start === undefined ? [] : [start]
  const keys = new Set(entered.map(formatKey))
  // The loop also walks the cells it pushes while it runs.
  for (const {x, z} of entered) {
    for (const next of [
      {x: x + 1, z},
      {x: x - 1, z},
      {x, z: z + 1},
      {x, z: z - 1}
    ]) {
      if (keys.has(formatKey(next)) || !canEnter(next)) continue
      keys.add(formatKey(next))
      entered.push(next)
    }
  }
  return keys
}

function formatShape(cells: VillageCell[]): string {
  const [first = {x: 0, z: 0}] = cells
  return cells
    .map(({x, z}) => formatKey({x: x - first.x, z: z - first.z}))
    .join(' ')
}

function formatKey({x, z}: VillageCell): string {
  return `${String(x)},${String(z)}`
}
