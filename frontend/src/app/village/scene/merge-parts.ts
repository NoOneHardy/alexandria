import type {BufferGeometry} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {MergedModel} from '../models/merged-model'
import type {ModelPart} from '../models/model-part'
import type {MaterialSlot} from '../models/material-slot'

// One geometry per material, so the scene draws a model in a few instanced
// meshes however detailed it is.
export function mergeParts(parts: ModelPart[]): MergedModel {
  const geometriesBySlot = new Map<MaterialSlot, BufferGeometry[]>()
  for (const [slot, geometry] of parts) {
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
