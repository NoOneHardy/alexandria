import {Box3, type BufferGeometry} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {BuildingModel} from '../models/building-model'
import type {BuildParts} from '../models/build-parts'
import type {MaterialSlot} from '../models/material-slot'
import {MAX_BUILDING_TURN_RADIANS} from './max-building-turn-radians'

const HALF_PLOT = 1.5

// Merges a variant's parts into one geometry per material, so the scene draws
// each variant in a few instanced meshes however detailed it is. Its parts face
// +z and stand on y = 0 within a 3 × 3 plot.
export function buildBuildingModel(buildParts: BuildParts): BuildingModel {
  const geometriesBySlot = new Map<MaterialSlot, BufferGeometry[]>()
  for (const [slot, geometry] of buildParts()) {
    const flat = geometry.index === null ? geometry : geometry.toNonIndexed()
    flat.deleteAttribute('uv')
    if (flat !== geometry) geometry.dispose()
    geometriesBySlot.set(slot, [...(geometriesBySlot.get(slot) ?? []), flat])
  }
  const model = new Map(
    [...geometriesBySlot].map(([slot, geometries]) => {
      const merged = mergeGeometries(geometries)
      for (const geometry of geometries) geometry.dispose()
      return [slot, merged]
    })
  )
  makeRoomToTurn(model)
  return model
}

// Shrinks the footprint of a model that fills its plot so far that its corners
// would leave the plot when the Building turns.
function makeRoomToTurn(model: BuildingModel): void {
  const bounds = new Box3()
  for (const geometry of model.values()) {
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  const halfWidth = Math.max(-bounds.min.x, bounds.max.x)
  const halfDepth = Math.max(-bounds.min.z, bounds.max.z)
  const cos = Math.cos(MAX_BUILDING_TURN_RADIANS)
  const sin = Math.sin(MAX_BUILDING_TURN_RADIANS)
  const furthestReach = Math.max(
    halfWidth * cos + halfDepth * sin,
    halfWidth * sin + halfDepth * cos
  )
  if (furthestReach <= HALF_PLOT) return
  const scale = HALF_PLOT / furthestReach
  for (const geometry of model.values()) geometry.scale(scale, 1, scale)
}
