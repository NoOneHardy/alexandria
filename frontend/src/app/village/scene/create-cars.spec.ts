import {Color, Matrix4, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestPlan} from '../testing/build-test-plan'
import {listResources} from '../testing/list-resources'
import {readInstancedMeshes} from '../testing/read-instanced-meshes'
import {recordDisposals} from '../testing/record-disposals'
import {createCars} from './create-cars'

const BUSY_PLAN = buildTestPlan({
  paths: [{from: {x: 18, z: 0}, to: {x: 0, z: 0}}],
  roadStage: 'busy-road'
})

function placeCars(plan = BUSY_PLAN, readColour = () => new Color()) {
  const cars = createCars(readColour)
  cars.place(plan)
  return cars
}

function readPlacements(cars: ReturnType<typeof createCars>): Matrix4[] {
  const [mesh] = readInstancedMeshes(cars)
  if (mesh === undefined) return []
  return Array.from({length: mesh.count}, (_, index) => {
    const placement = new Matrix4()
    mesh.getMatrixAt(index, placement)
    return placement
  })
}

function readPositions(cars: ReturnType<typeof createCars>): Vector3[] {
  return readPlacements(cars).map((placement) =>
    new Vector3().setFromMatrixPosition(placement)
  )
}

function readCarColours(cars: ReturnType<typeof createCars>): Set<string> {
  return new Set(
    readInstancedMeshes(cars).flatMap(({instanceColor}) =>
      instanceColor === null
        ? []
        : Array.from({length: instanceColor.count}, (_, index) =>
            new Color().fromBufferAttribute(instanceColor, index).getHexString()
          )
    )
  )
}

function listHexColours(...names: string[]): Set<string> {
  return new Set(names.map((name) => new Color(name).getHexString()))
}

describe('createCars', () => {
  it('puts cars on a busy road only', () => {
    const cars = placeCars()
    expect(cars.areOnRoad()).toBe(true)
    expect(readPositions(cars).length).toBeGreaterThan(1)

    cars.place({...BUSY_PLAN, roadStage: 'decorated-road'})

    expect(cars.areOnRoad()).toBe(false)
    expect(cars.group.children).toEqual([])
  })

  it('puts a car on a road too short for several', () => {
    const cars = placeCars({
      ...BUSY_PLAN,
      paths: [{from: {x: 2, z: 0}, to: {x: 0, z: 0}}]
    })

    expect(readPositions(cars)).toHaveLength(1)
  })

  it('draws a longer road with more instances, not with more meshes', () => {
    const cars = placeCars()
    const before = readInstancedMeshes(cars)

    cars.place({
      ...BUSY_PLAN,
      paths: [...BUSY_PLAN.paths, {from: {x: 36, z: 0}, to: {x: 18, z: 0}}]
    })

    const after = readInstancedMeshes(cars)
    expect(after).toHaveLength(before.length)
    expect(after[0]?.count).toBeGreaterThan(before[0]?.count ?? Infinity)
  })

  it('moves every part of every car forwards, front first', () => {
    const cars = placeCars()
    const before = readPlacements(cars)

    cars.drive(0.1)

    const after = readPlacements(cars)
    const forwards = after.map((placement, index) => {
      const from = before[index] ?? new Matrix4()
      const front = new Vector3(0, 0, 1).transformDirection(from)
      return new Vector3()
        .setFromMatrixPosition(placement)
        .sub(new Vector3().setFromMatrixPosition(from))
        .dot(front)
    })
    expect(Math.min(...forwards)).toBeGreaterThan(0.05)
    const [body, ...otherParts] = readInstancedMeshes(cars)
    for (const part of otherParts) {
      expect(part.instanceMatrix.array).toEqual(body?.instanceMatrix.array)
    }
  })

  it('keeps the cars apart and on the road however long they drive', () => {
    const cars = placeCars()

    for (let step = 0; step < 300; step++) {
      cars.drive(0.5)
      const positions = readPositions(cars)
      const gaps = positions.flatMap((position, index) =>
        positions.slice(index + 1).map((other) => position.distanceTo(other))
      )
      expect(Math.min(...gaps)).toBeGreaterThan(0.6)
      expect(
        positions.filter(({x, z}) => x < 0 || x > 18 || Math.abs(z) > 0.51)
      ).toEqual([])
    }
  })

  it('is never left out of a frame for where the cars started', () => {
    expect(
      readInstancedMeshes(placeCars()).filter(
        ({frustumCulled}) => frustumCulled
      )
    ).toEqual([])
  })

  it('takes the cars away and frees them when the road is no longer busy', () => {
    const cars = placeCars()
    const meshes = readInstancedMeshes(cars)
    const resources = [...meshes, ...meshes.map(({geometry}) => geometry)]
    const disposed = recordDisposals(resources)

    cars.place({...BUSY_PLAN, roadStage: 'decorated-road'})

    expect(disposed).toEqual(new Set(resources))
  })

  it('disposes of every mesh, geometry and material at the end', () => {
    const cars = placeCars()
    const resources = listResources(readInstancedMeshes(cars))
    const disposed = recordDisposals(resources)

    cars.dispose()

    expect(cars.group.children).toEqual([])
    expect(disposed).toEqual(new Set(resources))
  })

  it('paints the cars in several neutral colours of the Village, also when they arrive or the theme changes later', () => {
    let wood = 'brown'
    const cars = createCars(
      (token) => new Color(token === '--alx-village-wood' ? wood : 'gray')
    )
    cars.paint()

    cars.place(BUSY_PLAN)
    expect(readCarColours(cars)).toEqual(listHexColours('brown', 'gray'))

    wood = 'tan'
    cars.paint()
    expect(readCarColours(cars)).toEqual(listHexColours('tan', 'gray'))
  })
})
