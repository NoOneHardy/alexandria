import type {Building} from '@alexandria/common/building-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {Box3, type Color, Group, Matrix4, type Object3D} from 'three'
import type {BuildingInstances} from '../models/building-instances'
import type {CustomBuilding} from '../models/custom-building'
import type {MergedModel} from '../models/merged-model'
import type {PlacedBuildings} from '../models/placed-buildings'
import type {ReadColour} from '../models/read-colour'
import type {ReadModelFile} from '../models/read-model-file'
import {buildBuildingModel} from './build-building-model'
import {buildModelMeshes} from './build-model-meshes'
import {buildOvergrowth} from './build-overgrowth'
import {chooseBuildingTurn} from './choose-building-turn'
import {chooseBuildingVariant} from './choose-building-variant'
import {createSetModels} from './create-set-models'
import {createSlotMaterials} from './create-slot-materials'
import {SET_MODEL_MAX_HEIGHT} from './set-model-max-height'
import {disposeModel} from './dispose-model'
import {measureModel} from './measure-model'
import {mergeParts} from './merge-parts'
import {removeMeshes} from './remove-meshes'

interface BuildingsOptions {
  readColour: ReadColour
  readModelFile: ReadModelFile
  // The models of Custom Building Sets arrive after `place` has returned.
  onLateArrival: () => void
}

export function createBuildings({
  readColour,
  readModelFile,
  onLateArrival
}: BuildingsOptions) {
  const group = new Group()
  const materials = createSlotMaterials(readColour, {windowsLit: true})
  // The windows of a Shelved Building stay dark in the evening.
  const shelvedMaterials = createSlotMaterials(readColour)
  const setModels = createSetModels(readModelFile)
  let placedBuildings: BuildingInstances[] = []
  let tintedBuildings: BuildingInstances[] = []
  let customBuildings: CustomBuilding[] = []
  let awaitedModels = new Set<string>()

  function clear(): void {
    removeMeshes(
      group,
      placedBuildings.map(({mesh}) => mesh)
    )
    for (const {model} of customBuildings) {
      group.remove(model)
      disposeModel(model)
    }
    placedBuildings = []
    tintedBuildings = []
    customBuildings = []
    awaitedModels = new Set()
  }

  function placeModel(
    model: MergedModel,
    buildings: Building[],
    slotMaterials: ReturnType<typeof createSlotMaterials>,
    locate = locateBuilding
  ): void {
    const meshes = buildModelMeshes(model, slotMaterials, buildings.map(locate))
    for (const [slot, mesh] of meshes) {
      group.add(mesh)
      const instances = {mesh, buildings}
      placedBuildings.push(instances)
      if (slot === 'body') tintedBuildings.push(instances)
    }
  }

  function placeDefaultForms(buildings: Building[]): void {
    const buildingsByVariant = Map.groupBy(buildings, (building) =>
      chooseBuildingVariant(building)
    )
    for (const [buildParts, sameVariantBuildings] of buildingsByVariant) {
      const model = buildBuildingModel(buildParts)
      const activeBuildings = sameVariantBuildings.filter(
        ({shelved}) => !shelved
      )
      const shelvedBuildings = sameVariantBuildings.filter(
        ({shelved}) => shelved
      )
      if (activeBuildings.length > 0) {
        placeModel(model, activeBuildings, materials)
      }
      if (shelvedBuildings.length > 0) {
        placeModel(model, shelvedBuildings, shelvedMaterials)
        placeModel(
          mergeParts(buildOvergrowth(measureModel(model))),
          shelvedBuildings,
          shelvedMaterials
        )
      }
    }
    tint()
  }

  function placeSetModel(model: Object3D, building: Building): void {
    if (building.shelved) {
      placeModel(
        mergeParts(buildOvergrowth(new Box3().setFromObject(model, true))),
        [building],
        shelvedMaterials,
        locatePlot
      )
    }
    model.position.set(building.position.x, 0, building.position.z)
    group.add(model)
    customBuildings.push({model, building})
  }

  // The Plots stay empty until the model has loaded or failed to.
  async function awaitSetModel(
    modelHash: string,
    buildings: Building[]
  ): Promise<void> {
    const awaitedNow = awaitedModels
    awaitedNow.add(modelHash)
    const copyModel = await setModels.load(modelHash)
    // Other Buildings were placed meanwhile, or the scene is gone.
    if (awaitedModels !== awaitedNow) return
    awaitedNow.delete(modelHash)
    if (copyModel === undefined) placeDefaultForms(buildings)
    else {
      for (const building of buildings) placeSetModel(copyModel(), building)
    }
    onLateArrival()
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
    getPlacedBuildings(): PlacedBuildings {
      return {instances: placedBuildings, customBuildings}
    },
    awaitsSetModels(): boolean {
      return awaitedModels.size > 0
    },
    place(buildings: Building[]): void {
      clear()
      const buildingsByModel = Map.groupBy(
        buildings,
        ({modelHash}) => modelHash
      )
      for (const [modelHash, sameModelBuildings] of buildingsByModel) {
        if (modelHash === null) placeDefaultForms(sameModelBuildings)
        else void awaitSetModel(modelHash, sameModelBuildings)
      }
    },
    measureTallestHeight(): number {
      const tallestForm = placedBuildings.reduce(
        (tallestHeight, {mesh: {geometry}}) => {
          geometry.computeBoundingBox()
          return Math.max(tallestHeight, geometry.boundingBox?.max.y ?? 0)
        },
        0
      )
      const hasSetModels = customBuildings.length > 0 || awaitedModels.size > 0
      return hasSetModels
        ? Math.max(tallestForm, SET_MODEL_MAX_HEIGHT)
        : tallestForm
    },
    paint(): void {
      materials.paint()
      shelvedMaterials.paint()
      tint()
    },
    dispose(): void {
      clear()
      materials.dispose()
      shelvedMaterials.dispose()
    }
  }
}

// The model of a Custom Building Set faces the way it was made.
function locatePlot({position}: Building): Matrix4 {
  return new Matrix4().makeTranslation(position.x, 0, position.z)
}

function locateBuilding({position, variationSeed}: Building): Matrix4 {
  return new Matrix4()
    .makeRotationY(chooseBuildingTurn(variationSeed))
    .setPosition(position.x, 0, position.z)
}
