import {describe, expect, it} from 'vitest'
import {chooseBuildingTurn} from './choose-building-turn'

const HIGHEST_SEED = 2 ** 32 - 1

function chooseTurnInDegrees(variationSeed: number): number {
  return (chooseBuildingTurn(variationSeed) / Math.PI) * 180
}

describe('chooseBuildingTurn', () => {
  it.each([
    [0, -5],
    [HIGHEST_SEED / 4, -2.5],
    [HIGHEST_SEED / 2, 0],
    [HIGHEST_SEED, 5]
  ])('turns a Building with the seed %d by %d degrees', (seed, degrees) => {
    expect(chooseTurnInDegrees(seed)).toBeCloseTo(degrees)
  })
})
