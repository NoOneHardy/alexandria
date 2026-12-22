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
  brick: [
    () => buildBrick('crossed'),
    () => buildBrick('askew'),
    () => buildBrick('fallen')
  ],
  'construction-site': [
    () => buildConstructionSite('planks'),
    () => buildConstructionSite('barrels'),
    () => buildConstructionSite('gravel')
  ],
  hut: [
    () => buildHut('woodpile'),
    () => buildHut('barrels'),
    () => buildHut('bushes')
  ],
  house: [
    () => buildHouse('hedges', 'right'),
    () => buildHouse('trees', 'left'),
    () => buildHouse('flower-beds', 'right')
  ],
  mansion: [
    () => buildMansion('trees'),
    () => buildMansion('cypresses'),
    () => buildMansion('urns')
  ],
  supermarket: [
    () => buildSupermarket('one-car'),
    () => buildSupermarket('two-cars'),
    () => buildSupermarket('market-stall')
  ],
  skyscraper: [
    () => buildSkyscraper('antenna'),
    () => buildSkyscraper('water-tank'),
    () => buildSkyscraper('garden')
  ],
  'tower-complex': [
    () => buildTowerComplex('trees'),
    () => buildTowerComplex('pool'),
    () => buildTowerComplex('pavilion')
  ],
  scenery: [buildGrove, buildStatue, buildLampPost]
}
