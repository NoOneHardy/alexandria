import {beforeAll, describe, expect, it} from 'vitest'
import {findSpiralCell} from './find-spiral-cell.ts'
import {findSpiralLocation} from './find-spiral-location.ts'
import {locateNeighbourhoods} from './locate-neighbourhoods.ts'
import type {NeighbourhoodPlots} from './models/neighbourhood-plots.ts'
import type {VillageCell} from './models/village-cell.ts'
import type {VillageNeighbourhoodCell} from './tables/village-neighbourhood-cells.table.ts'

const VILLAGES = 30
const READS_PER_VILLAGE = 20
const SEED = 7
const PLOTS_PER_CELL = 16

type Cells = Map<string, VillageCell[]>
type Slots = Map<string, number>

interface Ground {
  cells: Cells
  slots: Map<string, Slots>
}

interface VillageRead {
  // The stored cells, with the Ideas that left and arrived since.
  before: Ground
  after: Ground
}

let reads: VillageRead[]

beforeAll(() => {
  reads = readGeneratedVillages()
})

describe('placing Neighbourhoods in generated Villages', () => {
  it('moves, shrinks, grows and empties Neighbourhoods, so the rules below are put to the test', () => {
    const changes = reads.flatMap(({before, after}) =>
      [...before.cells].map(([problemId, from]) => {
        const to = after.cells.get(problemId) ?? []
        if (to.length === 0) return 'emptied'
        if (to.length < from.length) return 'shrunk'
        if (to.length > from.length) return 'grown'
        if (formatCells(from) === formatCells(to)) return 'unchanged'
        return from.length === 1 ? 'moved' : 'moved with several cells'
      })
    )

    for (const change of [
      'emptied',
      'shrunk',
      'grown',
      'moved',
      'moved with several cells'
    ]) {
      expect(
        changes.filter((other) => other === change).length,
        change
      ).toBeGreaterThan(10)
    }
  })

  it('gives each cell to one Neighbourhood at most', () => {
    const broken = reads.find(({after}) => {
      const keys = [...after.cells.values()].flat().map(formatKey)
      return new Set(keys).size !== keys.length
    })

    expect(broken).toBeUndefined()
  })

  it('gives every Neighbourhood exactly the cells its Ideas need, and an emptied one none', () => {
    const broken = reads.find(
      ({before, after}) =>
        after.cells.size !== before.slots.size ||
        [...before.slots].some(
          ([problemId, slots]) =>
            after.cells.get(problemId)?.length !==
            Math.ceil(slots.size / PLOTS_PER_CELL)
        )
    )

    expect(broken).toBeUndefined()
  })

  it('gives every Idea a plot of its own in the cells of its Neighbourhood', () => {
    const broken = reads.find(({before, after}) =>
      [...before.slots].some(([problemId, slotsBefore]) => {
        const slots = after.slots.get(problemId) ?? new Map<string, number>()
        const plotCount =
          PLOTS_PER_CELL * (after.cells.get(problemId)?.length ?? 0)
        return (
          [...slotsBefore.keys()].some((ideaId) => !slots.has(ideaId)) ||
          new Set(slots.values()).size !== slotsBefore.size ||
          [...slots.values()].some((slot) => slot < 0 || slot >= plotCount)
        )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('moves no Building within a Neighbourhood that gives up no cell', () => {
    const broken = reads.find(({before, after}) =>
      [...before.slots].some(
        ([problemId, slotsBefore]) =>
          (before.cells.get(problemId)?.length ?? 0) <=
            (after.cells.get(problemId)?.length ?? 0) &&
          [...slotsBefore].some(
            ([ideaId, slot]) => after.slots.get(problemId)?.get(ideaId) !== slot
          )
      )
    )

    expect(broken).toBeUndefined()
  })

  it('keeps every Neighbourhood in one piece', () => {
    const broken = reads.find(({after}) =>
      [...after.cells.values()].some((cells) => {
        const own = new Set(cells.map(formatKey))
        return (
          walk(cells[0], (cell) => own.has(formatKey(cell))).size !== own.size
        )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('moves a Neighbourhood that keeps its number of cells as a whole', () => {
    const broken = reads.find(({before, after}) =>
      [...before.cells].some(([problemId, from]) => {
        const to = after.cells.get(problemId) ?? []
        return (
          from.length === to.length && formatShape(from) !== formatShape(to)
        )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('leaves no ground wrapped by a Neighbourhood', () => {
    const broken = reads.find(({after}) =>
      [...after.cells.values()].some((cells) => {
        const wall = new Set(cells.map(formatKey))
        // A Neighbourhood can only wrap cells within its own bounds.
        const left = Math.min(...cells.map(({x}) => x)) - 1
        const right = Math.max(...cells.map(({x}) => x)) + 1
        const front = -1
        const back = Math.max(...cells.map(({z}) => z)) + 1
        const open = walk(
          {x: left, z: front},
          (cell) =>
            cell.x >= left &&
            cell.x <= right &&
            cell.z >= front &&
            cell.z <= back &&
            !wall.has(formatKey(cell))
        )
        const groundCount = (right - left + 1) * (back - front + 1)
        return open.size + wall.size !== groundCount
      })
    )

    expect(broken).toBeUndefined()
  })

  it('leaves no Neighbourhood that could move closer to the centre', () => {
    const broken = reads.find(({after}) =>
      [...after.cells].some(([problemId, cells]) => {
        const total = sumLocations(cells)
        return listRooms(cells, after.cells, problemId).some(
          (room) => sumLocations(room) < total
        )
      })
    )

    expect(broken).toBeUndefined()
  })

  it('changes nothing on a repeated read', () => {
    const broken = reads.find(({after}) => {
      const repeated = locateGround(after)
      return formatGround(repeated) !== formatGround(after)
    })

    expect(broken).toBeUndefined()
  })
})

function readGeneratedVillages(): VillageRead[] {
  const pick = createPicker(SEED)
  let ideaCount = 0
  const nameIdea = () => {
    ideaCount += 1
    return `idea-${String(ideaCount)}`
  }
  return Array.from({length: VILLAGES}).flatMap(() => {
    const problemIds = Array.from(
      {length: 3 + pick(10)},
      (_, index) => `problem-${String(index)}`
    )
    // A Neighbourhood wraps another only once it is much larger.
    const oneDominates = pick(2) === 0
    let ground: Ground =
      pick(2) === 0
        ? {cells: new Map(), slots: new Map()}
        : scatterVillage(problemIds, pick, nameIdea)
    return Array.from({length: READS_PER_VILLAGE}, (): VillageRead => {
      const slots = new Map<string, Slots>()
      for (const [index, problemId] of problemIds.entries()) {
        const staying: Slots = new Map(ground.slots.get(problemId))
        const isGrowing = oneDominates ? index === 0 : pick(3) === 0
        // One in ten loses all its Ideas, and one in five many of them.
        const fate = isGrowing && pick(8) > 0 ? 9 : pick(10)
        for (const ideaId of [...staying.keys()]) {
          if (fate === 0 || (fate < 3 && pick(3) > 0)) staying.delete(ideaId)
        }
        const arrivals = fate === 0 ? 0 : pick(isGrowing ? 24 : 3)
        for (let count = 0; count < arrivals; count += 1) {
          const taken = new Set(staying.values())
          let free = 0
          while (taken.has(free)) free += 1
          staying.set(nameIdea(), free)
        }
        if (staying.size > 0) slots.set(problemId, staying)
      }
      const before = {cells: ground.cells, slots}
      ground = locateGround(before)
      return {before, after: ground}
    })
  })
}

// A Village as it was stored before it was kept compact: Neighbourhoods apart
// from each other, with cells they don't need.
function scatterVillage(
  problemIds: string[],
  pick: (choices: number) => number,
  nameIdea: () => string
): Ground {
  const ground: Ground = {cells: new Map(), slots: new Map()}
  for (const [index, problemId] of problemIds.entries()) {
    const cellCount = 1 + pick(4)
    const x = 2 * index - problemIds.length
    const front = pick(3)
    ground.cells.set(
      problemId,
      Array.from({length: cellCount}, (_, step) => ({x, z: front + step}))
    )
    const slots: Slots = new Map()
    for (let slot = 0; slot < PLOTS_PER_CELL * cellCount; slot += 1) {
      if (pick(3) === 0) slots.set(nameIdea(), slot)
    }
    ground.slots.set(problemId, slots)
  }
  return ground
}

function locateGround({cells, slots}: Ground): Ground {
  const neighbourhoods = [...slots].map(
    ([problemId, slotsByIdea]): NeighbourhoodPlots => ({problemId, slotsByIdea})
  )
  const stored = [...cells].flatMap(([problemId, owned]) =>
    owned.map((cell, cellNumber): VillageNeighbourhoodCell => ({
      problemId,
      cellNumber,
      location: findSpiralLocation(cell)
    }))
  )
  const {locationsByProblem, slotsByIdea} = locateNeighbourhoods(
    neighbourhoods,
    stored
  )
  return {
    cells: new Map(
      [...locationsByProblem].map(([problemId, locations]) => [
        problemId,
        locations.map(findSpiralCell)
      ])
    ),
    slots: new Map(
      [...slots].map(([problemId, before]) => [
        problemId,
        new Map(
          [...before.keys()].map((ideaId) => [
            ideaId,
            slotsByIdea.get(ideaId) ?? -1
          ])
        )
      ])
    )
  }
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

// Every place that a Neighbourhood would fit into with its shape. Further out
// than the Village reaches, none can be closer to the centre.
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
  const reach = Math.max(
    ...[...cells.values()].flat().map(({x, z}) => Math.max(Math.abs(x), z))
  )
  const xs = shape.map(({x}) => x)
  const front = Math.min(...shape.map(({z}) => z))
  const stepsRight = listNumbers(
    -reach - Math.max(...xs),
    reach - Math.min(...xs)
  )
  const stepsBack = listNumbers(-front, reach - front)
  return stepsRight
    .flatMap((right) =>
      stepsBack.map((back) =>
        shape.map(({x, z}) => ({x: x + right, z: z + back}))
      )
    )
    .filter((room) => room.every((cell) => !taken.has(formatKey(cell))))
}

function listNumbers(first: number, last: number): number[] {
  return Array.from({length: last - first + 1}, (_, index) => first + index)
}

function sumLocations(cells: VillageCell[]): number {
  return cells.reduce((sum, cell) => sum + findSpiralLocation(cell), 0)
}

function formatGround({cells, slots}: Ground): string {
  return JSON.stringify([
    [...cells]
      .map(([problemId, owned]) => `${problemId}: ${formatCells(owned)}`)
      .sort(),
    [...slots].map(([problemId, slotsByIdea]) => [problemId, [...slotsByIdea]])
  ])
}

function formatShape(cells: VillageCell[]): string {
  const [first = {x: 0, z: 0}] = cells
  return formatCells(cells.map(({x, z}) => ({x: x - first.x, z: z - first.z})))
}

function formatCells(cells: VillageCell[]): string {
  return cells.map(formatKey).join(' ')
}

function formatKey({x, z}: VillageCell): string {
  return `${String(x)},${String(z)}`
}
