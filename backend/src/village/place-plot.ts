import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {BRICKYARD_COLUMNS} from './brickyard-columns.ts'
import {BRICKYARD_ENTRANCE} from './brickyard-entrance.ts'
import type {VillageCell} from './models/village-cell.ts'
import {NEIGHBOURHOOD_COLUMNS} from './neighbourhood-columns.ts'
import {placeCell} from './place-cell.ts'
import {PLOT_SPACING} from './plot-spacing.ts'

// The grids are centred on their path, so it runs between the plots. A
// Neighbourhood grows away from the Brickyard, and the Brickyard away from the
// Village.
export function placePlot(
  home: VillageCell | null,
  slot: number
): VillagePosition {
  if (home === null) {
    return {
      x: offsetFromCentre(slot % BRICKYARD_COLUMNS, BRICKYARD_COLUMNS),
      z:
        BRICKYARD_ENTRANCE.z -
        (Math.floor(slot / BRICKYARD_COLUMNS) + 0.5) * PLOT_SPACING
    }
  }
  const centre = placeCell(home)
  return {
    x:
      centre.x +
      offsetFromCentre(slot % NEIGHBOURHOOD_COLUMNS, NEIGHBOURHOOD_COLUMNS),
    z:
      centre.z +
      offsetFromCentre(
        Math.floor(slot / NEIGHBOURHOOD_COLUMNS),
        NEIGHBOURHOOD_COLUMNS
      )
  }
}

function offsetFromCentre(index: number, count: number): number {
  return (index - (count - 1) / 2) * PLOT_SPACING
}
