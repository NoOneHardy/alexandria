import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {BRICKYARD_COLUMNS} from './brickyard-columns.ts'
import {BRICKYARD_ENTRANCE} from './brickyard-entrance.ts'
import type {VillageCell} from './models/village-cell.ts'
import {NEIGHBOURHOOD_COLUMNS} from './neighbourhood-columns.ts'
import {placeCell} from './place-cell.ts'
import {PLOT_SPACING} from './plot-spacing.ts'
import {PLOTS_PER_CELL} from './plots-per-cell.ts'

// The grids are centred on their path, so it runs between the plots. A
// Neighbourhood's cell fills away from the Brickyard, and the Brickyard grows away
// from the Village. A slot past the cell's last plot counts on in the next cell.
export function placePlot(
  home: VillageCell | null,
  slot: number
): VillagePosition {
  if (home === null) {
    return {
      x: measureOffsetFromCentre(slot % BRICKYARD_COLUMNS, BRICKYARD_COLUMNS),
      z:
        BRICKYARD_ENTRANCE.z -
        (Math.floor(slot / BRICKYARD_COLUMNS) + 0.5) * PLOT_SPACING
    }
  }
  const centre = placeCell(home)
  return {
    x:
      centre.x +
      measureOffsetFromCentre(
        slot % NEIGHBOURHOOD_COLUMNS,
        NEIGHBOURHOOD_COLUMNS
      ),
    z:
      centre.z +
      measureOffsetFromCentre(
        Math.floor((slot % PLOTS_PER_CELL) / NEIGHBOURHOOD_COLUMNS),
        NEIGHBOURHOOD_COLUMNS
      )
  }
}

function measureOffsetFromCentre(index: number, count: number): number {
  return (index - (count - 1) / 2) * PLOT_SPACING
}
