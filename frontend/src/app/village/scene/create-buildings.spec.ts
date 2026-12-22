import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {Color, Matrix4, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {BuildingInstances} from '../models/building-instances'
import {buildTestBuilding} from '../testing/build-test-building'
import {recordDisposals} from '../testing/record-disposals'
import {buildBuildingModel} from './build-building-model'
import {createBuildings} from './create-buildings'
import {MATERIAL_SLOTS} from './material-slots'

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'house', 6, -3)
const MUG = buildTestBuilding('mug', 'skyscraper', 6, 6)
const TREES = buildTestBuilding('trees', 'scenery', -6, 0)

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

    const slots = [...buildBuildingModel('house').keys()]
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
