import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {
  type CurvePath,
  Group,
  type InstancedMesh,
  Matrix4,
  type Vector3
} from 'three'
import type {ReadColour} from '../models/read-colour'
import {buildCar} from './build-car'
import {buildModelMeshes} from './build-model-meshes'
import {createSlotMaterials} from './create-slot-materials'
import {layCarCircuits} from './lay-car-circuits'
import {mergeParts} from './merge-parts'
import {removeMeshes} from './remove-meshes'
import {PATH_HEIGHT} from './path-height'

const DISTANCE_BETWEEN_CARS = 4.5
const DISTANCE_PER_SECOND = 1.2
const CAR_COLOURS = [
  '--alx-village-trim',
  '--alx-village-wood',
  '--alx-village-stone'
]

interface Car {
  circuit: CurvePath<Vector3>
  startDistance: number
}

export function createCars(readColour: ReadColour) {
  const group = new Group()
  const materials = createSlotMaterials(readColour)
  let cars: Car[] = []
  let drivenDistance = 0
  let bodies: InstancedMesh | undefined
  let meshes: InstancedMesh[] = []

  function clear(): void {
    removeMeshes(group, meshes)
    meshes = []
    bodies = undefined
  }

  function locateCar({circuit, startDistance}: Car): Matrix4 {
    const length = circuit.getLength()
    const progress = ((startDistance + drivenDistance) % length) / length
    const {x, z} = circuit.getPointAt(progress)
    const heading = circuit.getTangentAt(progress)
    return new Matrix4()
      .makeRotationY(Math.atan2(heading.x, heading.z))
      .setPosition(x, PATH_HEIGHT, z)
  }

  function tint(): void {
    if (bodies === undefined) return
    const colours = CAR_COLOURS.map(readColour)
    for (let index = 0; index < bodies.count; index++) {
      const colour = colours[index % colours.length]
      if (colour !== undefined) bodies.setColorAt(index, colour)
    }
    if (bodies.instanceColor !== null) bodies.instanceColor.needsUpdate = true
  }

  return {
    group,
    areOnRoad(): boolean {
      return cars.length > 0
    },
    place(plan: VillagePlan): void {
      clear()
      drivenDistance = 0
      cars = layCarCircuits(plan).flatMap(spreadCars)
      if (cars.length === 0) return
      const model = mergeParts(buildCar())
      const meshesBySlot = new Map(
        buildModelMeshes(model, materials, cars.map(locateCar))
      )
      bodies = meshesBySlot.get('body')
      meshes = [...meshesBySlot.values()]
      // three.js measures instances once, so it would go on looking for the
      // cars where they started.
      for (const mesh of meshes) mesh.frustumCulled = false
      group.add(...meshes)
      tint()
    },
    drive(seconds: number): void {
      drivenDistance += seconds * DISTANCE_PER_SECOND
      const placements = cars.map(locateCar)
      for (const mesh of meshes) {
        placements.forEach((placement, index) => {
          mesh.setMatrixAt(index, placement)
        })
        mesh.instanceMatrix.needsUpdate = true
      }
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

function spreadCars(circuit: CurvePath<Vector3>): Car[] {
  const length = circuit.getLength()
  const count = Math.max(1, Math.floor(length / DISTANCE_BETWEEN_CARS))
  return Array.from({length: count}, (_, index) => ({
    circuit,
    startDistance: (index * length) / count
  }))
}
