import {Box3, Color, InstancedMesh, Matrix4} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {recordDisposals} from '../testing/record-disposals'
import {createRoadDecorations} from './create-road-decorations'

const BUSY_PLAN = buildTestPlan({
  buildings: [
    buildTestBuilding('kettle', 'mansion', 4.5, 1.5),
    buildTestBuilding('teapot', 'mansion', 13.5, -1.5)
  ],
  paths: [{from: {x: 18, z: 0}, to: {x: 0, z: 0}}],
  roadStage: 'busy-road'
})

function readMeshes({
  group
}: ReturnType<typeof createRoadDecorations>): InstancedMesh[] {
  return group.children.filter(
    (child): child is InstancedMesh => child instanceof InstancedMesh
  )
}

function measureInstances(mesh: InstancedMesh): Box3[] {
  mesh.geometry.computeBoundingBox()
  const bounds = mesh.geometry.boundingBox ?? new Box3()
  return Array.from({length: mesh.count}, (_, index) => {
    const placement = new Matrix4()
    mesh.getMatrixAt(index, placement)
    return bounds.clone().applyMatrix4(placement)
  })
}

describe('createRoadDecorations', () => {
  it('draws a longer road with more instances, not with more meshes', () => {
    const decorations = createRoadDecorations(() => new Color())
    decorations.place(BUSY_PLAN)
    const before = readMeshes(decorations)

    decorations.place({
      ...BUSY_PLAN,
      paths: [...BUSY_PLAN.paths, {from: {x: 36, z: 0}, to: {x: 18, z: 0}}]
    })

    const after = readMeshes(decorations)
    expect(before.length).toBeGreaterThan(0)
    expect(after).toHaveLength(before.length)
    after.forEach((mesh, index) => {
      expect(mesh.count).toBeGreaterThan(before[index]?.count ?? Infinity)
    })
  })

  it('stands every decoration on the ground with no part of it over a Plot with a Building', () => {
    const decorations = createRoadDecorations(() => new Color())
    decorations.place(BUSY_PLAN)
    const plots = BUSY_PLAN.buildings.map(({position: {x, z}}) =>
      new Box3().setFromArray([x - 1.5, -1, z - 1.5, x + 1.5, 9, z + 1.5])
    )

    const parts = readMeshes(decorations).flatMap(measureInstances)

    expect(parts.length).toBeGreaterThan(0)
    expect(
      parts.filter((part) => plots.some((plot) => plot.intersectsBox(part)))
    ).toEqual([])
    expect(Math.min(...parts.map(({min}) => min.y))).toBeCloseTo(0)
  })

  it('paints the decorations in the neutral colours of the Village', () => {
    const decorations = createRoadDecorations(
      (token) => new Color(token === '--alx-village-foliage' ? 'green' : 'gray')
    )
    decorations.place(BUSY_PLAN)

    decorations.paint()

    const materials = readMeshes(decorations).map(({material}) => material)
    expect(materials).toContainEqual(
      expect.objectContaining({color: new Color('green')})
    )
    expect(materials).not.toContainEqual(
      expect.objectContaining({color: new Color('white')})
    )
  })

  it('takes the decorations away and frees them when the road is no longer decorated', () => {
    const decorations = createRoadDecorations(() => new Color())
    decorations.place(BUSY_PLAN)
    const meshes = readMeshes(decorations)
    const resources = [...meshes, ...meshes.map(({geometry}) => geometry)]
    const disposed = recordDisposals(resources)

    decorations.place({...BUSY_PLAN, roadStage: 'small-road'})

    expect(decorations.group.children).toEqual([])
    expect(disposed).toEqual(new Set(resources))
  })

  it('disposes of every mesh, geometry and material at the end', () => {
    const decorations = createRoadDecorations(() => new Color())
    decorations.place(BUSY_PLAN)
    const resources = readMeshes(decorations).flatMap((mesh) => [
      mesh,
      mesh.geometry,
      ...[mesh.material].flat()
    ])
    const disposed = recordDisposals(resources)

    decorations.dispose()

    expect(decorations.group.children).toEqual([])
    expect(disposed).toEqual(new Set(resources))
  })
})
