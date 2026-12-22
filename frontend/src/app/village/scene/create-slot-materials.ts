import {type Material, MeshStandardMaterial} from 'three'
import type {MaterialSlot} from '../models/material-slot'
import type {ReadColour} from '../models/read-colour'
import {MATERIAL_SLOTS} from './material-slots'

export function createSlotMaterials(readColour: ReadColour) {
  const materials = new Map(
    MATERIAL_SLOTS.map((slot) => [
      slot,
      new MeshStandardMaterial({
        flatShading: true,
        roughness: slot === 'glass' ? 0.35 : 0.85
      })
    ])
  )

  return {
    get(slot: MaterialSlot): Material | undefined {
      return materials.get(slot)
    },
    // The body is coloured per Building instead.
    paint(): void {
      for (const [slot, material] of materials) {
        if (slot !== 'body') {
          material.color = readColour(`--alx-village-${slot}`)
        }
      }
    },
    dispose(): void {
      for (const material of materials.values()) material.dispose()
    }
  }
}
