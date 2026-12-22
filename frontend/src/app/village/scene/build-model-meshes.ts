import {InstancedMesh, type Matrix4} from 'three'
import type {BuildingModel} from '../models/building-model'
import type {MaterialSlot} from '../models/material-slot'
import type {createSlotMaterials} from './create-slot-materials'

export function buildModelMeshes(
  model: BuildingModel,
  materials: ReturnType<typeof createSlotMaterials>,
  placements: Matrix4[]
): [MaterialSlot, InstancedMesh][] {
  return [...model].map(([slot, geometry]) => {
    const mesh = new InstancedMesh(
      geometry,
      materials.get(slot),
      placements.length
    )
    placements.forEach((placement, index) => {
      mesh.setMatrixAt(index, placement)
    })
    mesh.castShadow = true
    mesh.receiveShadow = true
    return [slot, mesh]
  })
}
