import type {Building} from '@alexandria/common/building-schema'
import {Raycaster, Triangle, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {BuildingInstances} from '../models/building-instances'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestModelFile} from '../testing/build-test-model-file'
import {listOvergrowth} from '../testing/list-overgrowth'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {placeTestModels} from '../testing/place-test-models'
import {readStandingGeometry} from '../testing/read-standing-geometry'
import {pickBuilding} from './pick-building'

function castDownOnto(x: number, z: number): Raycaster {
  return new Raycaster(new Vector3(x, 50, z), new Vector3(0, -1, 0))
}

function findPointOnSurface(
  instances: BuildingInstances,
  building: Building
): Vector3 {
  const geometry = readStandingGeometry(instances, building)
  if (geometry === undefined) throw new Error(`No ${building.ideaId} here`)
  return new Triangle()
    .setFromAttributeAndIndices(geometry.getAttribute('position'), 0, 1, 2)
    .getMidpoint(new Vector3())
}

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'house', 6, 0)
const MUG = buildTestBuilding('mug', 'skyscraper', 6, 6)

describe('pickBuilding', () => {
  it('finds the Building whose instance the ray hits', () => {
    const placed = placeTestBuildings([KETTLE, TEAPOT, MUG])

    expect(pickBuilding(castDownOnto(6, 0), placed)).toBe(TEAPOT)
    expect(pickBuilding(castDownOnto(0, 0), placed)).toBe(KETTLE)
    expect(pickBuilding(castDownOnto(6, 6), placed)).toBe(MUG)
  })

  it('finds a Shelved Building by its vines and its boards alone', () => {
    const shelvedKettle = {...KETTLE, shelved: true}
    const overgrowth = listOvergrowth(
      placeTestBuildings([shelvedKettle, TEAPOT]).instances,
      TEAPOT
    )

    expect(overgrowth).toHaveLength(2)
    for (const instances of overgrowth) {
      const onSurface = findPointOnSurface(instances, shelvedKettle)
      const fromAbove = castDownOnto(onSurface.x, onSurface.z)

      expect(
        pickBuilding(fromAbove, {instances: [instances], customBuildings: []})
      ).toBe(shelvedKettle)
    }
  })

  it('finds a Building by the model of its Custom Building Set, and the nearer Building before it', async () => {
    const buildings = await placeTestModels(
      [{...KETTLE, modelHash: 'kettle-model'}, TEAPOT],
      () => Promise.resolve(buildTestModelFile([1, 1, 1]))
    )
    const pick = (raycaster: Raycaster) =>
      pickBuilding(raycaster, buildings.getPlacedBuildings())?.ideaId

    expect(pick(castDownOnto(0, 0))).toBe('kettle')
    expect(pick(castDownOnto(6, 0))).toBe('teapot')
    expect(pick(castDownOnto(3, 3))).toBeUndefined()
    expect(
      pick(new Raycaster(new Vector3(40, 0.5, 0), new Vector3(-1, 0, 0)))
    ).toBe('teapot')
  })

  it.each([
    ['points', 0, 0.001],
    ['points', 0, 1000],
    ['lines', 1, 0.001],
    ['lines', 1, 1000]
  ])(
    'finds a Building made of %s only where it stands (mode %i, size %d)',
    async (_, mode, size) => {
      const buildings = await placeTestModels(
        [{...KETTLE, modelHash: 'kettle-model'}, TEAPOT],
        () =>
          Promise.resolve(
            buildTestModelFile([size, size, size], [0, 0, 0], {
              meshes: [{primitives: [{attributes: {POSITION: 0}, mode}]}]
            })
          )
      )
      const pick = (x: number, z: number) =>
        pickBuilding(castDownOnto(x, z), buildings.getPlacedBuildings())?.ideaId

      expect(pick(0.3, 0.2)).toBe('kettle')
      expect(pick(1.4, 0)).toBeUndefined()
      expect(pick(6, 0)).toBe('teapot')
    }
  )

  it('finds nothing where the ray passes between Buildings', () => {
    const placed = placeTestBuildings([KETTLE, TEAPOT, MUG])

    expect(pickBuilding(castDownOnto(3, 3), placed)).toBeUndefined()
  })

  it('finds the nearer of two Buildings in line', () => {
    const placed = placeTestBuildings([KETTLE, TEAPOT])
    const fromTheEast = new Raycaster(
      new Vector3(40, 0.5, 0),
      new Vector3(-1, 0, 0)
    )
    const fromTheWest = new Raycaster(
      new Vector3(-40, 0.5, 0),
      new Vector3(1, 0, 0)
    )

    expect(pickBuilding(fromTheEast, placed)).toBe(TEAPOT)
    expect(pickBuilding(fromTheWest, placed)).toBe(KETTLE)
  })

  it('finds nothing in an empty Village', () => {
    expect(
      pickBuilding(castDownOnto(0, 0), placeTestBuildings([]))
    ).toBeUndefined()
  })
})
