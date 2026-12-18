import {Raycaster, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {pickBuilding} from './pick-building'

function castDownOnto(x: number, z: number): Raycaster {
  return new Raycaster(new Vector3(x, 50, z), new Vector3(0, -1, 0))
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
    expect(pickBuilding(castDownOnto(0, 0), [])).toBeUndefined()
  })
})
