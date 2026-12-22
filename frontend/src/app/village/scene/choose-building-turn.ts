import {MAX_BUILDING_TURN_RADIANS} from './max-building-turn-radians'

const HIGHEST_SEED = 2 ** 32 - 1

// The angle about the middle of the Plot.
export function chooseBuildingTurn(variationSeed: number): number {
  return ((variationSeed / HIGHEST_SEED) * 2 - 1) * MAX_BUILDING_TURN_RADIANS
}
