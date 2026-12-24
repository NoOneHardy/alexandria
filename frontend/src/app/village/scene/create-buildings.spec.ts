import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import type {Building} from '@alexandria/common/building-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {Box3, Color, Euler, Matrix4, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {BuildingInstances} from '../models/building-instances'
import {buildTestBuilding} from '../testing/build-test-building'
import {listOvergrowth} from '../testing/list-overgrowth'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {readStandingGeometry} from '../testing/read-standing-geometry'
import {recordDisposals} from '../testing/record-disposals'
import {buildBuildingModel} from './build-building-model'
import {buildHouse} from './build-house'
import {createBuildings} from './create-buildings'
import {MATERIAL_SLOTS} from './material-slots'

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'house', 6, -3)
const MUG = buildTestBuilding('mug', 'skyscraper', 6, 6)
const TREES = buildTestBuilding('trees', 'scenery', -6, 0)

const HIGHEST_SEED = 2 ** 32 - 1

// One Building per variant of every form, turned as far as it goes to one side
// and then to the other.
const EVERY_VARIANT_AT_ITS_WIDEST = buildingFormSchema.options.flatMap(
  (form, row) =>
    [0, 1, 2, HIGHEST_SEED - 2, HIGHEST_SEED - 1, HIGHEST_SEED].map(
      (variationSeed, column) =>
        buildTestBuilding(
          `${form} ${String(variationSeed)}`,
          form,
          column * 3,
          row * 3,
          variationSeed
        )
    )
)

function measureStandingBuilding(
  building: Building,
  placedBuildings: BuildingInstances[]
): Box3 {
  const bounds = new Box3()
  for (const instances of placedBuildings) {
    const geometry = readStandingGeometry(instances, building)
    if (geometry === undefined) continue
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  return bounds
}

function readTints(
  buildings: ReturnType<typeof createBuildings>
): Map<string, string> {
  const tints = new Map<string, string>()
  for (const {
    mesh,
    buildings: sameFormBuildings
  } of buildings.getPlacedBuildings()) {
    if (mesh.instanceColor === null) continue
    sameFormBuildings.forEach(({ideaId}, index) => {
      const colour = new Color()
      mesh.getColorAt(index, colour)
      tints.set(ideaId, colour.getHexString())
    })
  }
  return tints
}

function readResources(buildings: ReturnType<typeof createBuildings>) {
  const placedBuildings = buildings.getPlacedBuildings()
  return {
    instanceResources: placedBuildings.flatMap(({mesh}) => [
      mesh,
      mesh.geometry
    ]),
    materials: placedBuildings.flatMap(({mesh}) => mesh.material)
  }
}

function countTintUploads(placedBuildings: BuildingInstances[]): number {
  return placedBuildings.reduce(
    (uploads, {mesh}) => uploads + (mesh.instanceColor?.version ?? 0),
    0
  )
}

describe('createBuildings', () => {
  it('lays vines and boards over a Shelved Building alone, until its Idea is revived', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place([KETTLE, TEAPOT])
    const meshCount = buildings.getPlacedBuildings().length
    const shelvedTeapot = {...TEAPOT, shelved: true}

    buildings.place([KETTLE, shelvedTeapot])

    const overgrowth = listOvergrowth(buildings.getPlacedBuildings(), KETTLE)
    expect(buildings.getPlacedBuildings()).toHaveLength(
      meshCount + overgrowth.length
    )
    expect(overgrowth).toHaveLength(2)
    for (const instances of overgrowth) {
      expect(instances.buildings).toEqual([shelvedTeapot])
    }

    buildings.place([KETTLE, TEAPOT])

    expect(buildings.getPlacedBuildings()).toHaveLength(meshCount)
  })

  it('sizes the vines and the boards of every variant by its Building', () => {
    for (const active of EVERY_VARIANT_AT_ITS_WIDEST) {
      const shelved = {...active, shelved: true}
      const placed = placeTestBuildings([active, shelved])
      const building = measureStandingBuilding(active, placed)
      const buildingSize = building.getSize(new Vector3())
      const overgrowth = listOvergrowth(placed, active)

      expect(overgrowth, active.ideaId).toHaveLength(2)
      for (const vinesOrBoards of overgrowth) {
        const bounds = measureStandingBuilding(shelved, [vinesOrBoards])
        const size = bounds.getSize(new Vector3())
        expect(size.x, active.ideaId).toBeGreaterThan(buildingSize.x * 0.7)
        expect(size.z, active.ideaId).toBeGreaterThan(buildingSize.z * 0.7)
        expect(bounds.max.y, active.ideaId).toBeLessThan(building.max.y + 0.2)
      }
    }
  })

  it('places an instance of its form at the position of each Building', () => {
    const buildings = createBuildings(() => new Color())

    buildings.place([KETTLE, MUG, TEAPOT])

    const placedBuildings = buildings.getPlacedBuildings()
    expect(buildings.group.children).toEqual(
      placedBuildings.map(({mesh}) => mesh)
    )
    expect(
      new Set(placedBuildings.flatMap((instances) => instances.buildings))
    ).toEqual(new Set([KETTLE, TEAPOT, MUG]))
    for (const {mesh, buildings: sameFormBuildings} of placedBuildings) {
      sameFormBuildings.forEach(({position}, index) => {
        const matrix = new Matrix4()
        mesh.getMatrixAt(index, matrix)
        expect(new Vector3().setFromMatrixPosition(matrix)).toMatchObject({
          x: position.x,
          y: 0,
          z: position.z
        })
      })
    }
  })

  it.each([
    {look: 'every variant', shelved: false},
    {look: 'every variant with its vines and boards', shelved: true}
  ])(
    'stands $look on the ground within its Plot, however far it turns',
    ({shelved}) => {
      const buildings = createBuildings(() => new Color())
      const everyVariant = EVERY_VARIANT_AT_ITS_WIDEST.map((building) => ({
        ...building,
        shelved
      }))

      buildings.place(everyVariant)

      for (const building of everyVariant) {
        const {x, z} = building.position
        const bounds = measureStandingBuilding(
          building,
          buildings.getPlacedBuildings()
        )
        expect(bounds.min.y, building.ideaId).toBeCloseTo(0)
        expect(bounds.min.x, building.ideaId).toBeGreaterThanOrEqual(x - 1.5)
        expect(bounds.max.x, building.ideaId).toBeLessThanOrEqual(x + 1.5)
        expect(bounds.min.z, building.ideaId).toBeGreaterThanOrEqual(z - 1.5)
        expect(bounds.max.z, building.ideaId).toBeLessThanOrEqual(z + 1.5)
      }
    }
  )

  it('turns Buildings of the same form differently', () => {
    const buildings = createBuildings(() => new Color())

    buildings.place([
      KETTLE,
      buildTestBuilding('teapot', 'house', 6, 0, HIGHEST_SEED)
    ])

    const [placed] = buildings.getPlacedBuildings()
    const [kettleTurn, teapotTurn] = [0, 1].map((index) => {
      const matrix = new Matrix4()
      placed?.mesh.getMatrixAt(index, matrix)
      return new Euler().setFromRotationMatrix(matrix).y
    })
    expect(kettleTurn).toBeLessThan(0)
    expect(teapotTurn).toBeGreaterThan(0)
  })

  it('draws a few hundred Buildings with the meshes of their variants alone', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place(EVERY_VARIANT_AT_ITS_WIDEST)
    const meshCount = buildings.getPlacedBuildings().length

    buildings.place(
      Array.from({length: 6}, () => EVERY_VARIANT_AT_ITS_WIDEST).flat()
    )

    expect(buildings.getPlacedBuildings()).toHaveLength(meshCount)
  })

  it('tints each Building by its Idea Type', () => {
    const colours = new Map(
      ideaTypeSchema.options.map((ideaType, index) => [
        `--alx-idea-${ideaType}`,
        new Color(index + 1)
      ])
    )
    const buildings = createBuildings(
      (token) => colours.get(token) ?? new Color()
    )

    buildings.place(
      ideaTypeSchema.options.map((ideaType, index) => ({
        ...buildTestBuilding(ideaType, 'house', index * 6, 0),
        colourKey: ideaType
      }))
    )

    expect(readTints(buildings)).toEqual(
      new Map(
        ideaTypeSchema.options.map((ideaType, index) => [
          ideaType,
          new Color(index + 1).getHexString()
        ])
      )
    )
  })

  it('tints the Buildings again and uploads the tints when the theme changes', () => {
    let themeColour = 'red'
    const buildings = createBuildings(() => new Color(themeColour))
    buildings.place([KETTLE])
    const uploadsBefore = countTintUploads(buildings.getPlacedBuildings())

    themeColour = 'white'
    buildings.paint()

    expect(readTints(buildings).get('kettle')).toBe('ffffff')
    expect(countTintUploads(buildings.getPlacedBuildings())).toBeGreaterThan(
      uploadsBefore
    )
  })

  it('leaves Buildings it has replaced untinted when the theme changes', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place([KETTLE])
    const replacedBuildings = buildings.getPlacedBuildings()
    const uploadsBefore = countTintUploads(replacedBuildings)

    buildings.place([])
    buildings.paint()

    expect(countTintUploads(replacedBuildings)).toBe(uploadsBefore)
  })

  it('paints each material in its own colour and tints only the body', () => {
    const colours = new Map(
      MATERIAL_SLOTS.map((slot, index) => [
        `--alx-village-${slot}`,
        new Color(index + 1)
      ])
    )
    const buildings = createBuildings(
      (token) => colours.get(token) ?? new Color()
    )
    buildings.place([KETTLE])

    buildings.paint()

    const slots = [
      ...buildBuildingModel(() => buildHouse('hedges', 'right')).keys()
    ]
    expect(
      buildings.getPlacedBuildings().map(({mesh}) => ({
        material: mesh.material,
        tinted: mesh.instanceColor !== null
      }))
    ).toMatchObject(
      slots.map((slot) => ({
        material: {
          color:
            slot === 'body' ? new Color() : colours.get(`--alx-village-${slot}`)
        },
        tinted: slot === 'body'
      }))
    )
  })

  it('measures the tallest Building, and nothing in an empty Village', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place([MUG])
    const skyscraperHeight = buildings.measureTallestHeight()

    buildings.place([KETTLE])
    expect(buildings.measureTallestHeight()).toBeLessThan(skyscraperHeight)

    buildings.place([KETTLE, MUG, TREES])
    expect(buildings.measureTallestHeight()).toBe(skyscraperHeight)

    buildings.place([])
    expect(buildings.measureTallestHeight()).toBe(0)
  })

  it('replaces and disposes of what it placed before, but keeps the materials', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place([KETTLE, MUG])
    const {instanceResources, materials} = readResources(buildings)
    const disposedInstanceResources = recordDisposals(instanceResources)
    const disposedMaterials = recordDisposals(materials)

    buildings.place([])

    expect(buildings.group.children).toEqual([])
    expect(buildings.getPlacedBuildings()).toEqual([])
    expect(disposedInstanceResources).toEqual(new Set(instanceResources))
    expect(disposedMaterials.size).toBe(0)
  })

  it('disposes of every instance, geometry and material at the end', () => {
    const buildings = createBuildings(() => new Color())
    buildings.place([KETTLE, MUG])
    const {instanceResources, materials} = readResources(buildings)
    const disposed = recordDisposals([...instanceResources, ...materials])

    buildings.dispose()

    expect(buildings.group.children).toEqual([])
    expect(disposed).toEqual(new Set([...instanceResources, ...materials]))
  })
})
