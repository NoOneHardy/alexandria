import type {Building} from '@alexandria/common/building-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {type Color, Group, Matrix4} from 'three'
import type {BuildingInstances} from '../models/building-instances'
import type {MergedModel} from '../models/merged-model'
import type {ReadColour} from '../models/read-colour'
import {buildBuildingModel} from './build-building-model'
import {buildModelMeshes} from './build-model-meshes'
import {buildOvergrowth} from './build-overgrowth'
import {chooseBuildingTurn} from './choose-building-turn'
import {chooseBuildingVariant} from './choose-building-variant'
import {createSlotMaterials} from './create-slot-materials'
import {measureModel} from './measure-model'
import {mergeParts} from './merge-parts'
import {removeMeshes} from './remove-meshes'

export function createBuildings(readColour: ReadColour) {
  const group = new Group()
  const materials = createSlotMaterials(readColour)
  let placedBuildings: BuildingInstances[] = []
  let tintedBuildings: BuildingInstances[] = []

  function clear(): void {
    removeMeshes(
      group,
      placedBuildings.map(({mesh}) => mesh)
    )
    placedBuildings = []
    tintedBuildings = []
  }

  function placeModel(model: MergedModel, buildings: Building[]): void {
    const meshes = buildModelMeshes(
      model,
      materials,
      buildings.map(locateBuilding)
    )
    for (const [slot, mesh] of meshes) {
      group.add(mesh)
      const instances = {mesh, buildings}
      placedBuildings.push(instances)
      if (slot === 'body') tintedBuildings.push(instances)
    }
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
      const buildingsByVariant = Map.groupBy(buildings, (building) =>
        chooseBuildingVariant(building)
      )
      for (const [buildParts, sameVariantBuildings] of buildingsByVariant) {
        const model = buildBuildingModel(buildParts)
        placeModel(model, sameVariantBuildings)
        const shelvedBuildings = sameVariantBuildings.filter(
          ({shelved}) => shelved
        )
        if (shelvedBuildings.length > 0) {
          placeModel(
            mergeParts(buildOvergrowth(measureModel(model))),
            shelvedBuildings
          )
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
      materials.paint()
      tint()
    },
    dispose(): void {
      clear()
      materials.dispose()
    }
  }
}

function locateBuilding({position, variationSeed}: Building): Matrix4 {
  return new Matrix4()
    .makeRotationY(chooseBuildingTurn(variationSeed))
    .setPosition(position.x, 0, position.z)
}
