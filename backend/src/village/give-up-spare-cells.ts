import {countCellsNeeded} from './count-cells-needed.ts'
import {findCellNumber} from './find-cell-number.ts'
import {isInOnePiece} from './is-in-one-piece.ts'
import {moveIntoFreePlots} from './move-into-free-plots.ts'
import {PLOTS_PER_CELL} from './plots-per-cell.ts'
import {wrapsGround} from './wraps-ground.ts'

interface Ground {
  slotsByIdea: ReadonlyMap<string, number>
  // In the order of the cell numbers.
  locations: number[]
}

export function giveUpSpareCells({slotsByIdea, locations}: Ground): Ground {
  const cellCount = countCellsNeeded(slotsByIdea.size)
  let ground: Ground = {slotsByIdea, locations}
  while (ground.locations.length > cellCount) {
    ground = giveUpCell(ground, chooseSpareCellNumber(ground))
  }
  // Villages from before Neighbourhoods had several cells may hold a slot past
  // the last cell.
  return {
    ...ground,
    slotsByIdea: moveIntoFreePlots(
      ground.slotsByIdea,
      (slot) => findCellNumber(slot) >= cellCount
    )
  }
}

function chooseSpareCellNumber({slotsByIdea, locations}: Ground): number {
  const cellNumbers = [...slotsByIdea.values()].map(findCellNumber)
  const countBuildings = (cellNumber: number) =>
    cellNumbers.filter((number) => number === cellNumber).length
  const spare = locations
    .map((location, cellNumber) => ({
      cellNumber,
      location,
      buildingCount: countBuildings(cellNumber)
    }))
    .sort(
      (a, b) => a.buildingCount - b.buildingCount || b.location - a.location
    )
    .find(({location}) => {
      const rest = locations.filter((other) => other !== location)
      return isInOnePiece(rest) && !wrapsGround(rest)
    })
  if (spare === undefined) {
    throw new Error(`No cell can be given up of ${locations.join(', ')}`)
  }
  return spare.cellNumber
}

function giveUpCell(
  {slotsByIdea, locations}: Ground,
  spareCellNumber: number
): Ground {
  const moved = moveIntoFreePlots(
    slotsByIdea,
    (slot) => findCellNumber(slot) === spareCellNumber
  )
  return {
    slotsByIdea: new Map(
      [...moved].map(([ideaId, slot]) => [
        ideaId,
        findCellNumber(slot) > spareCellNumber ? slot - PLOTS_PER_CELL : slot
      ])
    ),
    locations: locations.filter(
      (_, cellNumber) => cellNumber !== spareCellNumber
    )
  }
}
