import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {Group, type InstancedMesh, Matrix4} from 'three'
import type {ReadColour} from '../models/read-colour'
import {buildModelMeshes} from './build-model-meshes'
import {chooseRoadDecorations} from './choose-road-decorations'
import {createSlotMaterials} from './create-slot-materials'
import {mergeParts} from './merge-parts'
import {removeMeshes} from './remove-meshes'
import {ROAD_DECORATION_BUILDERS} from './road-decoration-builders'

export function createRoadDecorations(readColour: ReadColour) {
  const group = new Group()
  const materials = createSlotMaterials(readColour)
  let meshes: InstancedMesh[] = []

  function clear(): void {
    removeMeshes(group, meshes)
    meshes = []
  }

  return {
    group,
    place(plan: VillagePlan): void {
      clear()
      const decorationsByKind = Map.groupBy(
        chooseRoadDecorations(plan),
        ({kind}) => kind
      )
      for (const [kind, decorations] of decorationsByKind) {
        const placements = decorations.map(({position}) =>
          new Matrix4().setPosition(position.x, 0, position.z)
        )
        const model = mergeParts(ROAD_DECORATION_BUILDERS[kind]())
        for (const [, mesh] of buildModelMeshes(model, materials, placements)) {
          meshes.push(mesh)
        }
      }
      // `add` without an argument logs an error.
      for (const mesh of meshes) group.add(mesh)
    },
    paint(): void {
      materials.paint()
    },
    dispose(): void {
      clear()
      materials.dispose()
    }
  }
}
