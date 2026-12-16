import {NEIGHBOURHOOD_COLUMNS} from './neighbourhood-columns.ts'
import {PLOT_SPACING} from './plot-spacing.ts'

// A plot's width of open ground on each side keeps Neighbourhoods apart.
export const NEIGHBOURHOOD_SPACING = PLOT_SPACING * (NEIGHBOURHOOD_COLUMNS + 2)
