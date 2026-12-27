import {Box3, Color, Mesh, ShadowMaterial, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {recordDisposals} from '../testing/record-disposals'
import {createGround} from './create-ground'

const EMPTY_PLAN = buildTestPlan()
const PLAN_WITH_PATH = buildTestPlan({
  buildings: [buildTestBuilding('kettle', 'house', 10, -6)],
  paths: [{from: {x: 0, z: 0}, to: {x: 0, z: 18}}]
})

function readMeshes({group}: ReturnType<typeof createGround>): Mesh[] {
  return group.children.filter((child): child is Mesh => child instanceof Mesh)
}

describe('createGround', () => {
  it('measures the Village past every Building and path, and lays ground for the shadows beyond it', () => {
    const ground = createGround(() => new Color())

    const bounds = ground.lay(PLAN_WITH_PATH, 6)

    expect(bounds.min).toMatchObject({x: -4, z: -10})
    expect(bounds.max).toMatchObject({x: 14, z: 22})
    const [groundMesh] = readMeshes(ground)
    const drawn = new Box3().setFromObject(groundMesh ?? new Mesh())
    expect(drawn.min.x).toBeCloseTo(-10)
    expect(drawn.min.z).toBeCloseTo(-16)
    expect(drawn.max.x).toBeCloseTo(20)
    expect(drawn.max.y).toBeCloseTo(0)
    expect(drawn.max.z).toBeCloseTo(28)
  })

  it('stays as large on a day when less of the Village stands, with the paths of that day', () => {
    const ground = createGround(() => new Color())
    const whole = ground.lay(PLAN_WITH_PATH, 6)
    const [groundBefore] = readMeshes(ground)
    const sizeBefore = new Box3().setFromObject(groundBefore ?? new Mesh())

    const bounds = ground.lay(PLAN_WITH_PATH, 6, EMPTY_PLAN)

    expect(bounds).toEqual(whole)
    const [groundMesh, ...paths] = readMeshes(ground)
    expect(new Box3().setFromObject(groundMesh ?? new Mesh())).toEqual(
      sizeBefore
    )
    expect(paths).toEqual([])
  })

  it('has the roads of the shown day', () => {
    const ground = createGround(
      (token) => new Color(token === '--alx-village-gravel' ? 'grey' : 'tan')
    )

    ground.lay({...PLAN_WITH_PATH, roadStage: 'busy-road'}, 0, {
      ...PLAN_WITH_PATH,
      roadStage: 'gravel'
    })

    expect(readMeshes(ground).at(-1)?.material).toMatchObject({
      color: new Color('grey')
    })
  })

  it('lays bare ground around the centre of an empty Village', () => {
    const ground = createGround(() => new Color())

    const bounds = ground.lay(EMPTY_PLAN, 0)

    expect(bounds.min).toMatchObject({x: -4, z: -4})
    expect(bounds.max).toMatchObject({x: 4, z: 4})
    expect(readMeshes(ground)).toHaveLength(1)
  })

  it('paints the paths in their colour, and only shadows on the ground, which the page shows through', () => {
    const ground = createGround(
      (token) => new Color(token === '--alx-village-dirt' ? 'tan' : 'green')
    )
    ground.lay(PLAN_WITH_PATH, 0)

    ground.paint(0.45)

    const [groundMesh, path] = readMeshes(ground)
    expect(groundMesh?.material).toBeInstanceOf(ShadowMaterial)
    expect(groundMesh?.material).toMatchObject({opacity: 0.45})
    expect(path?.material).toMatchObject({color: new Color('tan')})
  })

  it.each(['decorated-road', 'busy-road'] as const)(
    'repaints and widens the paths once they are a %s',
    (roadStage) => {
      const ground = createGround(
        (token) =>
          new Color(token === `--alx-village-${roadStage}` ? 'gray' : 'tan')
      )
      const readPath = () => {
        const path = readMeshes(ground)[1] ?? new Mesh()
        const width = new Box3().setFromObject(path).getSize(new Vector3()).x
        return {material: path.material, width}
      }
      ground.lay(PLAN_WITH_PATH, 0)
      ground.paint(0.2)
      const dirtWidth = readPath().width

      ground.lay({...PLAN_WITH_PATH, roadStage}, 0)

      expect(readPath().material).toMatchObject({color: new Color('gray')})
      expect(readPath().width).toBeGreaterThan(dirtWidth)
    }
  )

  it('replaces and disposes of what it laid before, but keeps the materials', () => {
    const ground = createGround(() => new Color())
    ground.lay(PLAN_WITH_PATH, 0)
    const before = readMeshes(ground)
    const geometries = before.map(({geometry}) => geometry)
    const disposedGeometries = recordDisposals(geometries)
    const disposedMaterials = recordDisposals(
      before.flatMap(({material}) => material)
    )

    ground.lay(EMPTY_PLAN, 0)

    expect(readMeshes(ground)).toHaveLength(1)
    expect(before).not.toContain(readMeshes(ground)[0])
    expect(disposedGeometries).toEqual(new Set(geometries))
    expect(disposedMaterials.size).toBe(0)
  })

  it('disposes of every geometry and material at the end', () => {
    const ground = createGround(() => new Color())
    ground.lay(PLAN_WITH_PATH, 0)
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
