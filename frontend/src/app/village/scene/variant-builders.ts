import type {BuildingForm} from '@alexandria/common/building-form-schema'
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

export const VARIANT_BUILDERS: Record<BuildingForm, readonly BuildParts[]> = {
  brick: [buildBrick],
  'construction-site': [buildConstructionSite],
  hut: [buildHut],
  house: [buildHouse],
  mansion: [buildMansion],
  supermarket: [buildSupermarket],
  skyscraper: [buildSkyscraper],
  'tower-complex': [buildTowerComplex],
  scenery: [buildGrove, buildStatue, buildLampPost]
}
