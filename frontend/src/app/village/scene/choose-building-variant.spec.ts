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

const ONLY_VARIANTS: [BuildingForm, BuildParts][] = [
  ['brick', buildBrick],
  ['construction-site', buildConstructionSite],
  ['hut', buildHut],
  ['house', buildHouse],
  ['mansion', buildMansion],
  ['supermarket', buildSupermarket],
  ['skyscraper', buildSkyscraper],
  ['tower-complex', buildTowerComplex]
]

describe('chooseBuildingVariant', () => {
  it.each(ONLY_VARIANTS)('builds a %s with its own builder', (form, build) => {
    expect(chooseBuildingVariant({form, variationSeed: 1})).toBe(build)
  })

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
