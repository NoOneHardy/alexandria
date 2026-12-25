import {type Material, MeshStandardMaterial} from 'three'
import type {MaterialSlot} from '../models/material-slot'
import type {ReadColour} from '../models/read-colour'
import {MATERIAL_SLOTS} from './material-slots'

const WINDOW_LIGHT_INTENSITY = 0.95

export function createSlotMaterials(
  readColour: ReadColour,
  {windowsLit}: {windowsLit: boolean} = {windowsLit: false}
) {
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
    // The body is coloured per instance instead.
    paint(): void {
      for (const [slot, material] of materials) {
        if (slot !== 'body') {
          material.color = readColour(`--alx-village-${slot}`)
        }
        if (slot === 'glass' && windowsLit) {
          material.emissive = readColour('--alx-village-window-light')
          material.emissiveIntensity = WINDOW_LIGHT_INTENSITY
        }
      }
    },
    dispose(): void {
      for (const material of materials.values()) material.dispose()
    }
  }
}
