import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import {Box3, Color, Mesh} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {recordDisposals} from '../testing/record-disposals'
import {createGround} from './create-ground'

const EMPTY_PLAN: VillagePlan = {
  neighbourhoods: [],
  buildings: [],
  scenery: [],
  paths: [],
  roadStage: 'dirt'
}
const PLAN_WITH_PATH: VillagePlan = {
  ...EMPTY_PLAN,
  buildings: [buildTestBuilding('kettle', 'house', 10, -6)],
  paths: [{from: {x: 0, z: 0}, to: {x: 0, z: 18}}]
}

function readMeshes({group}: ReturnType<typeof createGround>): Mesh[] {
  return group.children.filter((child): child is Mesh => child instanceof Mesh)
}

describe('createGround', () => {
  it('lays ground that reaches past every Building and path', () => {
    const ground = createGround(() => new Color())

    const bounds = ground.lay(PLAN_WITH_PATH)

    expect(bounds.min).toMatchObject({x: -4, z: -10})
    expect(bounds.max).toMatchObject({x: 14, z: 22})
    const [groundMesh] = readMeshes(ground)
    const drawn = new Box3().setFromObject(groundMesh ?? new Mesh())
    expect(drawn.min.x).toBeCloseTo(-4)
    expect(drawn.min.z).toBeCloseTo(-10)
    expect(drawn.max.x).toBeCloseTo(14)
    expect(drawn.max.y).toBeCloseTo(0)
    expect(drawn.max.z).toBeCloseTo(22)
  })

  it('lays bare ground around the centre of an empty Village', () => {
    const ground = createGround(() => new Color())

    const bounds = ground.lay(EMPTY_PLAN)

    expect(bounds.min).toMatchObject({x: -4, z: -4})
    expect(bounds.max).toMatchObject({x: 4, z: 4})
    expect(readMeshes(ground)).toHaveLength(1)
  })

  it('paints the ground and the paths in their own colours', () => {
    const ground = createGround(
      (token) => new Color(token === '--alx-village-path' ? 'tan' : 'green')
    )
    ground.lay(PLAN_WITH_PATH)

    ground.paint()

    expect(readMeshes(ground).map(({material}) => material)).toMatchObject([
      {color: new Color('green')},
      {color: new Color('tan')}
    ])
  })

  it('replaces and disposes of what it laid before, but keeps the materials', () => {
    const ground = createGround(() => new Color())
    ground.lay(PLAN_WITH_PATH)
    const before = readMeshes(ground)
    const geometries = before.map(({geometry}) => geometry)
    const disposedGeometries = recordDisposals(geometries)
    const disposedMaterials = recordDisposals(
      before.flatMap(({material}) => material)
    )

    ground.lay(EMPTY_PLAN)

    expect(readMeshes(ground)).toHaveLength(1)
    expect(before).not.toContain(readMeshes(ground)[0])
    expect(disposedGeometries).toEqual(new Set(geometries))
    expect(disposedMaterials.size).toBe(0)
  })

  it('disposes of every geometry and material at the end', () => {
    const ground = createGround(() => new Color())
    ground.lay(PLAN_WITH_PATH)
    const resources = readMeshes(ground).flatMap(({geometry, material}) => [
      geometry,
      ...[material].flat()
    ])
    const disposed = recordDisposals(resources)

    ground.dispose()

    expect(ground.group.children).toEqual([])
    expect(disposed).toEqual(new Set(resources))
  })
})
