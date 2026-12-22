import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {describe, expect, it} from 'vitest'
import type {BuildParts} from '../models/build-parts'
import {buildBrick} from './build-brick'
import {buildConstructionSite} from './build-construction-site'
import {buildGrove} from './build-grove'
import {buildHouse} from './build-house'
import {buildHut} from './build-hut'
import {buildLampPost} from './build-lamp-post'
import {buildMansion} from './build-mansion'
import {buildSkyscraper} from './build-skyscraper'
import {buildStatue} from './build-statue'
import {buildSupermarket} from './build-supermarket'
import {buildTowerComplex} from './build-tower-complex'
import {chooseBuildingVariant} from './choose-building-variant'

const HIGHEST_SEED = 2 ** 32 - 1

// The variants of each form for the seeds 0, 1 and 2. Another order would change
// the look of Buildings that people already know.
const VARIANTS_IN_ORDER: [BuildingForm, BuildParts[]][] = [
  [
    'brick',
    (['crossed', 'askew', 'fallen'] as const).map(
      (detail) => () => buildBrick(detail)
    )
  ],
  [
    'construction-site',
    (['planks', 'barrels', 'gravel'] as const).map(
      (detail) => () => buildConstructionSite(detail)
    )
  ],
  [
    'hut',
    (['woodpile', 'barrels', 'bushes'] as const).map(
      (detail) => () => buildHut(detail)
    )
  ],
  [
    'house',
    [
      () => buildHouse('hedges', 'right'),
      () => buildHouse('trees', 'left'),
      () => buildHouse('flower-beds', 'right')
    ]
  ],
  [
    'mansion',
    (['trees', 'cypresses', 'urns'] as const).map(
      (detail) => () => buildMansion(detail)
    )
  ],
  [
    'supermarket',
    (['one-car', 'two-cars', 'market-stall'] as const).map(
      (detail) => () => buildSupermarket(detail)
    )
  ],
  [
    'skyscraper',
    (['antenna', 'water-tank', 'garden'] as const).map(
      (detail) => () => buildSkyscraper(detail)
    )
  ],
  [
    'tower-complex',
    (['trees', 'pool', 'pavilion'] as const).map(
      (detail) => () => buildTowerComplex(detail)
    )
  ]
]

function readShape(buildParts: BuildParts) {
  return buildParts().map(([slot, geometry]) => [
    slot,
    [...geometry.getAttribute('position').array]
  ])
}

describe('chooseBuildingVariant', () => {
  it.each(VARIANTS_IN_ORDER)(
    'gives a %s the details its seed stands for',
    (form, variants) => {
      const chooseShape = (variationSeed: number) =>
        readShape(chooseBuildingVariant({form, variationSeed}))

      variants.forEach((buildParts, index) => {
        expect(chooseShape(index)).toEqual(readShape(buildParts))
        expect(chooseShape(index + variants.length)).toEqual(
          readShape(buildParts)
        )
      })
    }
  )

  it.each([
    [0, 'trees', buildGrove],
    [1, 'a statue', buildStatue],
    [2, 'a lamp post', buildLampPost],
    [3, 'trees', buildGrove],
    [HIGHEST_SEED, 'trees', buildGrove]
  ])('turns scenery with the seed %i into %s', (variationSeed, _, build) => {
    expect(chooseBuildingVariant({form: 'scenery', variationSeed})).toBe(build)
  })
})
