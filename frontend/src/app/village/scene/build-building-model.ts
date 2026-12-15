import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {BufferGeometry} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {BuildingModel} from '../models/building-model'
import type {BuildingPart} from '../models/building-part'
import type {MaterialSlot} from '../models/material-slot'
import {buildBrick} from './build-brick'
import {buildConstructionSite} from './build-construction-site'
import {buildHouse} from './build-house'
import {buildHut} from './build-hut'
import {buildMansion} from './build-mansion'
import {buildScenery} from './build-scenery'
import {buildSkyscraper} from './build-skyscraper'
import {buildSupermarket} from './build-supermarket'
import {buildTowerComplex} from './build-tower-complex'

const BUILDERS: Record<BuildingForm, () => BuildingPart[]> = {
  brick: buildBrick,
  'construction-site': buildConstructionSite,
  hut: buildHut,
  house: buildHouse,
  mansion: buildMansion,
  supermarket: buildSupermarket,
  skyscraper: buildSkyscraper,
  'tower-complex': buildTowerComplex,
  scenery: buildScenery
}

/**
 * Builds a form from three.js primitives and merges its parts into one
 * geometry per material, so the scene draws each form in a few instanced
 * meshes however detailed it is. A form faces +z and stands on y = 0 within
 * a 3 × 3 plot.
 */
export function buildBuildingModel(form: BuildingForm): BuildingModel {
  const geometriesBySlot = new Map<MaterialSlot, BufferGeometry[]>()
  for (const [slot, geometry] of BUILDERS[form]()) {
    const flat = geometry.index === null ? geometry : geometry.toNonIndexed()
    flat.deleteAttribute('uv')
    if (flat !== geometry) geometry.dispose()
    geometriesBySlot.set(slot, [...(geometriesBySlot.get(slot) ?? []), flat])
  }
  return new Map(
    [...geometriesBySlot].map(([slot, geometries]) => {
      const merged = mergeGeometries(geometries)
      for (const geometry of geometries) geometry.dispose()
      return [slot, merged]
    })
  )
}
