import {Vector2} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {pickNearestBuilding} from './pick-nearest-building'

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'house', 3, 0)
const BUILDINGS = [
  {building: KETTLE, points: [new Vector2(100, 100), new Vector2(100, 80)]},
  {building: TEAPOT, points: [new Vector2(130, 100), new Vector2(130, 60)]}
]

describe('pickNearestBuilding', () => {
  it('picks the Building with the closest point', () => {
    expect(pickNearestBuilding(new Vector2(112, 100), BUILDINGS, 26)).toBe(
      KETTLE
    )
    expect(pickNearestBuilding(new Vector2(120, 100), BUILDINGS, 26)).toBe(
      TEAPOT
    )
    expect(pickNearestBuilding(new Vector2(110, 62), BUILDINGS, 26)).toBe(
      TEAPOT
    )
  })

  it('picks nothing out of reach', () => {
    expect(
      pickNearestBuilding(new Vector2(112, 100), BUILDINGS, 9)
    ).toBeUndefined()
  })
})
