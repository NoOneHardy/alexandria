import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import type {Building} from '@alexandria/common/building-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {
  Box3,
  Color,
  Euler,
  Light,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3
} from 'three'
import {describe, expect, it, vi} from 'vitest'
import {settle} from '../../shared/testing/settle'
import type {BuildingInstances} from '../models/building-instances'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestModelFile} from '../testing/build-test-model-file'
import {createTestBuildings} from '../testing/create-test-buildings'
import {listOvergrowth} from '../testing/list-overgrowth'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {placeTestModels} from '../testing/place-test-models'
import {readStandingGeometry} from '../testing/read-standing-geometry'
import {recordDisposals} from '../testing/record-disposals'
import {buildBuildingModel} from './build-building-model'
import {buildHouse} from './build-house'
import type {createBuildings} from './create-buildings'
import {SET_MODEL_MAX_HEIGHT} from './set-model-max-height'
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
  } of buildings.getPlacedBuildings().instances) {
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
  const placedBuildings = buildings.getPlacedBuildings().instances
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
    const buildings = createTestBuildings()
    buildings.place([KETTLE, TEAPOT])
    const meshCount = buildings.getPlacedBuildings().instances.length
    const shelvedTeapot = {...TEAPOT, shelved: true}

    buildings.place([KETTLE, shelvedTeapot])

    const overgrowth = listOvergrowth(
      buildings.getPlacedBuildings().instances,
      KETTLE
    )
    // The Shelved Building stands apart from the others, so that its windows
    // can stay dark.
    expect(buildings.getPlacedBuildings().instances).toHaveLength(
      meshCount * 2 + overgrowth.length
    )
    expect(overgrowth).toHaveLength(2)
    for (const instances of overgrowth) {
      expect(instances.buildings).toEqual([shelvedTeapot])
    }

    buildings.place([KETTLE, TEAPOT])

    expect(buildings.getPlacedBuildings().instances).toHaveLength(meshCount)
  })

  it('sizes the vines and the boards of every variant by its Building', () => {
    for (const active of EVERY_VARIANT_AT_ITS_WIDEST) {
      const shelved = {...active, shelved: true}
      const {instances: placed} = placeTestBuildings([active, shelved])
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
    const buildings = createTestBuildings()

    buildings.place([KETTLE, MUG, TEAPOT])

    const placedBuildings = buildings.getPlacedBuildings().instances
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
      const buildings = createTestBuildings()
      const everyVariant = EVERY_VARIANT_AT_ITS_WIDEST.map((building) => ({
        ...building,
        shelved
      }))

      buildings.place(everyVariant)

      for (const building of everyVariant) {
        const {x, z} = building.position
        const bounds = measureStandingBuilding(
          building,
          buildings.getPlacedBuildings().instances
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
    const buildings = createTestBuildings()

    buildings.place([
      KETTLE,
      buildTestBuilding('teapot', 'house', 6, 0, HIGHEST_SEED)
    ])

    const [placed] = buildings.getPlacedBuildings().instances
    const [kettleTurn, teapotTurn] = [0, 1].map((index) => {
      const matrix = new Matrix4()
      placed?.mesh.getMatrixAt(index, matrix)
      return new Euler().setFromRotationMatrix(matrix).y
    })
    expect(kettleTurn).toBeLessThan(0)
    expect(teapotTurn).toBeGreaterThan(0)
  })

  it('draws a few hundred Buildings with the meshes of their variants alone', () => {
    const buildings = createTestBuildings()
    buildings.place(EVERY_VARIANT_AT_ITS_WIDEST)
    const meshCount = buildings.getPlacedBuildings().instances.length

    buildings.place(
      Array.from({length: 6}, () => EVERY_VARIANT_AT_ITS_WIDEST).flat()
    )

    expect(buildings.getPlacedBuildings().instances).toHaveLength(meshCount)
  })

  it('tints each Building by its Idea Type', () => {
    const colours = new Map(
      ideaTypeSchema.options.map((ideaType, index) => [
        `--alx-idea-${ideaType}`,
        new Color(index + 1)
      ])
    )
    const buildings = createTestBuildings({
      readColour: (token) => colours.get(token) ?? new Color()
    })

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
    const buildings = createTestBuildings({
      readColour: () => new Color(themeColour)
    })
    buildings.place([KETTLE])
    const uploadsBefore = countTintUploads(
      buildings.getPlacedBuildings().instances
    )

    themeColour = 'white'
    buildings.paint()

    expect(readTints(buildings).get('kettle')).toBe('ffffff')
    expect(
      countTintUploads(buildings.getPlacedBuildings().instances)
    ).toBeGreaterThan(uploadsBefore)
  })

  it('leaves Buildings it has replaced untinted when the theme changes', () => {
    const buildings = createTestBuildings()
    buildings.place([KETTLE])
    const replacedBuildings = buildings.getPlacedBuildings().instances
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
    const buildings = createTestBuildings({
      readColour: (token) => colours.get(token) ?? new Color()
    })
    buildings.place([KETTLE])

    buildings.paint()

    const slots = [
      ...buildBuildingModel(() => buildHouse('hedges', 'right')).keys()
    ]
    expect(
      buildings.getPlacedBuildings().instances.map(({mesh}) => ({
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

  it('lights the windows of every Building but the Shelved ones', () => {
    const windowLight = new Color('gold')
    const buildings = createTestBuildings({
      readColour: (token) =>
        token === '--alx-village-window-light' ? windowLight : new Color()
    })
    const shelvedTeapot = {...TEAPOT, shelved: true}
    buildings.place([KETTLE, shelvedTeapot])

    buildings.paint()

    const listLights = (building: Building): Color[] =>
      buildings
        .getPlacedBuildings()
        .instances.filter((instances) => instances.buildings.includes(building))
        .flatMap(({mesh}) => mesh.material)
        .filter((material) => material instanceof MeshStandardMaterial)
        .map(({emissive}) => emissive)
        .filter((light) => light.getHex() !== 0)
    expect(listLights(KETTLE)).toEqual([windowLight])
    expect(listLights(shelvedTeapot)).toEqual([])
  })

  it('measures the tallest Building, and nothing in an empty Village', () => {
    const buildings = createTestBuildings()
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
    const buildings = createTestBuildings()
    buildings.place([KETTLE, MUG])
    const {instanceResources, materials} = readResources(buildings)
    const disposedInstanceResources = recordDisposals(instanceResources)
    const disposedMaterials = recordDisposals(materials)

    buildings.place([])

    expect(buildings.group.children).toEqual([])
    expect(buildings.getPlacedBuildings().instances).toEqual([])
    expect(disposedInstanceResources).toEqual(new Set(instanceResources))
    expect(disposedMaterials.size).toBe(0)
  })

  it('disposes of every instance, geometry and material at the end', () => {
    const buildings = createTestBuildings()
    buildings.place([KETTLE, MUG])
    const {instanceResources, materials} = readResources(buildings)
    const disposed = recordDisposals([...instanceResources, ...materials])

    buildings.dispose()

    expect(buildings.group.children).toEqual([])
    expect(disposed).toEqual(new Set([...instanceResources, ...materials]))
  })
})

const CUSTOM_KETTLE = {...KETTLE, modelHash: 'kettle-model'}
const CUSTOM_TEAPOT = {...TEAPOT, modelHash: 'teapot-model'}

function measureCustomBuilding(
  buildings: ReturnType<typeof createBuildings>
): Box3 {
  const [custom] = buildings.getPlacedBuildings().customBuildings
  if (custom === undefined) throw new Error('No model was placed')
  return new Box3().setFromObject(custom.model, true)
}

function listMeshes(model: Object3D): Mesh[] {
  const meshes: Mesh[] = []
  model.traverse((part) => {
    if (part instanceof Mesh) meshes.push(part as Mesh)
  })
  return meshes
}

describe('createBuildings with the models of Custom Building Sets', () => {
  it('shows the model in place of the default form, once it has loaded', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE, MUG], () =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )

    expect(
      buildings
        .getPlacedBuildings()
        .customBuildings.map(({building}) => building)
    ).toEqual([CUSTOM_KETTLE])
    expect(buildings.awaitsSetModels()).toBe(false)
    for (const instances of buildings.getPlacedBuildings().instances) {
      expect(instances.buildings).toEqual([MUG])
    }
  })

  it.each([
    ['tiny', [0.001, 0.002, 0.001], [0.05, 0.07, -0.09]],
    ['huge', [4000, 8000, 4000], [5000, 7000, -9000]]
  ] as const)(
    'fits a %s model to the middle of its Plot and keeps its proportions',
    async (_, size, modelMiddle) => {
      const placed = {...CUSTOM_KETTLE, position: {x: 6, z: -3}}

      const buildings = await placeTestModels([placed], () =>
        Promise.resolve(buildTestModelFile(size, modelMiddle))
      )

      const bounds = measureCustomBuilding(buildings)
      const fitted = bounds.getSize(new Vector3())
      const middle = bounds.getCenter(new Vector3())
      expect(bounds.min.y).toBeCloseTo(0)
      expect(middle.x).toBeCloseTo(6)
      expect(middle.z).toBeCloseTo(-3)
      expect(fitted.x).toBeCloseTo(2.4)
      expect(fitted.z).toBeCloseTo(fitted.x)
      expect(fitted.y).toBeCloseTo(2 * fitted.x)
    }
  )

  it('keeps a thin model from growing without end', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(buildTestModelFile([0.01, 1, 0.01]))
    )

    expect(measureCustomBuilding(buildings).max.y).toBeCloseTo(
      SET_MODEL_MAX_HEIGHT
    )
  })

  it('leaves the colours of the model alone when the theme changes', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )

    buildings.paint()

    const [custom] = buildings.getPlacedBuildings().customBuildings
    const [mesh] = custom === undefined ? [] : listMeshes(custom.model)
    expect((mesh?.material as MeshStandardMaterial).color).toEqual(
      new Color(1, 0, 0)
    )
  })

  it.each<[string, () => Promise<ArrayBuffer>]>([
    ['cannot be read', () => Promise.reject(new Error('Not found'))],
    ['is broken', () => Promise.resolve(new ArrayBuffer(8))],
    ['has nothing to see', () => Promise.resolve(buildTestModelFile([0, 0, 0]))]
  ])(
    'shows the default form when the model %s, and the other Buildings as ever',
    async (_, readBrokenFile) => {
      const buildings = await placeTestModels(
        [CUSTOM_KETTLE, CUSTOM_TEAPOT, MUG],
        (modelHash) =>
          modelHash === CUSTOM_KETTLE.modelHash
            ? readBrokenFile()
            : Promise.resolve(buildTestModelFile([1, 1, 1]))
      )

      expect(
        new Set(
          buildings
            .getPlacedBuildings()
            .instances.flatMap((instances) => instances.buildings)
        )
      ).toEqual(new Set([CUSTOM_KETTLE, MUG]))
      expect(
        buildings
          .getPlacedBuildings()
          .customBuildings.map(({building}) => building)
      ).toEqual([CUSTOM_TEAPOT])
      expect(readTints(buildings).has('kettle')).toBe(true)
    }
  )

  it('places the other Buildings without waiting for a model', () => {
    const buildings = createTestBuildings({
      readModelFile: () => Promise.withResolvers<ArrayBuffer>().promise
    })

    buildings.place([CUSTOM_KETTLE, MUG])

    expect(buildings.getPlacedBuildings().instances[0]?.buildings).toEqual([
      MUG
    ])
    expect(buildings.measureTallestHeight()).toBe(SET_MODEL_MAX_HEIGHT)
    expect(buildings.awaitsSetModels()).toBe(true)
  })

  it('reads a model once for all the Buildings that show it', async () => {
    const readModelFile = vi.fn<() => Promise<ArrayBuffer>>(() =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )
    const twin = {...CUSTOM_TEAPOT, modelHash: CUSTOM_KETTLE.modelHash}
    const buildings = await placeTestModels(
      [CUSTOM_KETTLE, twin],
      readModelFile
    )

    buildings.place([CUSTOM_KETTLE, twin])
    await vi.waitFor(() => {
      expect(buildings.getPlacedBuildings().customBuildings).toHaveLength(2)
    })

    expect(readModelFile).toHaveBeenCalledTimes(1)
  })

  it('lays vines and boards over the model of a Shelved Idea, within its Plot', async () => {
    const shelved = {...CUSTOM_KETTLE, shelved: true, position: {x: 6, z: -3}}

    const buildings = await placeTestModels([shelved], () =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )

    expect(buildings.getPlacedBuildings().customBuildings).toHaveLength(1)
    const overgrowth = buildings.getPlacedBuildings().instances
    expect(overgrowth).toHaveLength(2)
    const bounds = measureStandingBuilding(shelved, overgrowth)
    // The model is a block, so only what lies outside it can be seen.
    for (const vinesOrBoards of overgrowth) {
      const seen = measureStandingBuilding(shelved, [vinesOrBoards])
      expect(seen.min.z).toBeLessThan(-4.2)
      expect(seen.max.z).toBeGreaterThan(-1.8)
    }
    expect(bounds.min.x).toBeGreaterThanOrEqual(4.5)
    expect(bounds.max.x).toBeLessThanOrEqual(7.5)
    expect(bounds.min.z).toBeGreaterThanOrEqual(-4.5)
    expect(bounds.max.z).toBeLessThanOrEqual(-1.5)
  })

  it('lays the vines and boards straight, as the model stands', async () => {
    const shelved = {
      ...CUSTOM_KETTLE,
      shelved: true,
      variationSeed: HIGHEST_SEED
    }

    const buildings = await placeTestModels([shelved], () =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )

    for (const {mesh} of buildings.getPlacedBuildings().instances) {
      const matrix = new Matrix4()
      mesh.getMatrixAt(0, matrix)
      expect(new Euler().setFromRotationMatrix(matrix).y).toBe(0)
    }
  })

  it('shows the scene the file names', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(
        buildTestModelFile([1, 1, 1], [0, 0, 0], {
          scene: 1,
          scenes: [{name: 'Empty'}, {nodes: [0]}]
        })
      )
    )

    expect(buildings.getPlacedBuildings().customBuildings).toHaveLength(1)
  })

  it('keeps no extra data of a model, which every copy would hold again', async () => {
    const extras = {note: 'kettle'}
    const extensions = {EXAMPLE_unknown: {note: 'kettle'}}
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(
        buildTestModelFile([1, 1, 1], [0, 0, 0], {
          nodes: [{mesh: 0, extras, extensions}],
          meshes: [
            {
              primitives: [{attributes: {POSITION: 0}, extras, extensions}],
              extras,
              extensions
            }
          ]
        })
      )
    )

    const [custom] = buildings.getPlacedBuildings().customBuildings
    const userData: string[] = []
    custom?.model.traverse((part) => {
      userData.push(JSON.stringify(part.userData))
    })
    expect(custom).toBeDefined()
    expect(userData.join('')).not.toContain('kettle')
  })

  it('leaves out the lights and the animations of a model', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(
        buildTestModelFile([1, 1, 1], [0, 0, 0], {
          nodes: [{mesh: 0, extensions: {KHR_lights_punctual: {light: 0}}}],
          extensions: {KHR_lights_punctual: {lights: [{type: 'point'}]}},
          // Would fail to load.
          animations: [{channels: [{sampler: 7, target: {node: 0}}]}]
        })
      )
    )

    const [custom] = buildings.getPlacedBuildings().customBuildings
    let lights = 0
    custom?.model.traverse((part) => {
      if (part instanceof Light) lights++
    })
    expect(custom).toBeDefined()
    expect(lights).toBe(0)
  })

  it('disposes of the geometries and materials of a model with the rest', async () => {
    const buildings = await placeTestModels([CUSTOM_KETTLE], () =>
      Promise.resolve(buildTestModelFile([1, 1, 1]))
    )
    const resources = buildings
      .getPlacedBuildings()
      .customBuildings.flatMap(({model}) => listMeshes(model))
      .flatMap(({geometry, material}) => [geometry, ...[material].flat()])
    const disposed = recordDisposals(resources)

    buildings.dispose()

    expect(resources).toHaveLength(2)
    expect(disposed).toEqual(new Set(resources))
    expect(buildings.group.children).toEqual([])
    expect(buildings.getPlacedBuildings().customBuildings).toEqual([])
  })

  it('places nothing that arrives after the scene is gone', async () => {
    const {promise, resolve} = Promise.withResolvers<ArrayBuffer>()
    const onLateArrival = vi.fn<() => void>()
    const buildings = createTestBuildings({
      readModelFile: () => promise,
      onLateArrival
    })
    buildings.place([CUSTOM_KETTLE])

    buildings.dispose()
    resolve(buildTestModelFile([1, 1, 1]))
    await settle()

    expect(onLateArrival).not.toHaveBeenCalled()
    expect(buildings.group.children).toEqual([])
  })
})
