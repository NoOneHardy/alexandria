import type {Building} from '@alexandria/common/building-schema'
import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {
  type BufferGeometry,
  type Color,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshStandardMaterial
} from 'three'
import type {BuildingInstances} from '../models/building-instances'
import type {ReadColour} from '../models/read-colour'
import {buildBuildingModel} from './build-building-model'
import {MATERIAL_SLOTS} from './material-slots'

export function createBuildings(readColour: ReadColour) {
  const group = new Group()
  const materials = new Map(
    MATERIAL_SLOTS.map((slot) => [
      slot,
      new MeshStandardMaterial({
        flatShading: true,
        roughness: slot === 'glass' ? 0.35 : 0.85
      })
    ])
  )
  let placedBuildings: BuildingInstances[] = []
  let tintedBuildings: BuildingInstances[] = []

  function clear(): void {
    for (const {mesh} of placedBuildings) {
      group.remove(mesh)
      mesh.geometry.dispose()
      mesh.dispose()
    }
    placedBuildings = []
    tintedBuildings = []
  }

  function tint(): void {
    const palette: Record<IdeaType, Color> = {
      software: readColour('--alx-idea-software'),
      'physical-product': readColour('--alx-idea-physical-product'),
      business: readColour('--alx-idea-business'),
      'creative-work': readColour('--alx-idea-creative-work'),
      other: readColour('--alx-idea-other')
    }
    for (const {mesh, buildings} of tintedBuildings) {
      buildings.forEach(({colourKey}, index) => {
        mesh.setColorAt(index, palette[colourKey])
      })
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true
    }
  }

  return {
    group,
    getPlacedBuildings(): BuildingInstances[] {
      return placedBuildings
    },
    place(buildings: Building[]): void {
      clear()
      for (const form of buildingFormSchema.options) {
        const sameFormBuildings = buildings.filter(
          (building) => building.form === form
        )
        if (sameFormBuildings.length === 0) continue
        for (const [slot, geometry] of buildBuildingModel(form)) {
          const mesh = placeInstances(
            geometry,
            materials.get(slot),
            sameFormBuildings
          )
          group.add(mesh)
          const instances = {mesh, buildings: sameFormBuildings}
          placedBuildings.push(instances)
          if (slot === 'body') tintedBuildings.push(instances)
        }
      }
      tint()
    },
    measureTallestHeight(): number {
      return placedBuildings.reduce((tallestHeight, {mesh: {geometry}}) => {
        geometry.computeBoundingBox()
        return Math.max(tallestHeight, geometry.boundingBox?.max.y ?? 0)
      }, 0)
    },
    paint(): void {
      for (const [slot, material] of materials) {
        if (slot !== 'body') {
          material.color = readColour(`--alx-village-${slot}`)
        }
      }
      tint()
    },
    dispose(): void {
      clear()
      for (const material of materials.values()) material.dispose()
    }
  }
}

function placeInstances(
  geometry: BufferGeometry,
  material: Material | undefined,
  buildings: Building[]
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, buildings.length)
  buildings.forEach(({position}, index) => {
    mesh.setMatrixAt(
      index,
      new Matrix4().makeTranslation(position.x, 0, position.z)
    )
  })
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}
