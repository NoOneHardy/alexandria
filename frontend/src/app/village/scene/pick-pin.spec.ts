import {Vector2} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {pickPin} from './pick-pin'

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'house', 3, 0)
const PINS = [
  {building: KETTLE, left: 100, top: 100, width: 20, height: 25},
  {building: TEAPOT, left: 112, top: 100, width: 20, height: 25}
]

describe('pickPin', () => {
  it('picks the Building whose pin lies under the point', () => {
    expect(pickPin(new Vector2(102, 110), PINS, 1)).toBe(KETTLE)
    expect(pickPin(new Vector2(130, 110), PINS, 1)).toBe(TEAPOT)
  })

  it('picks the closer one where two pins overlap', () => {
    expect(pickPin(new Vector2(113, 110), PINS, 1)).toBe(KETTLE)
    expect(pickPin(new Vector2(119, 110), PINS, 1)).toBe(TEAPOT)
  })

  it('picks a pin just beside the point only within reach', () => {
    expect(pickPin(new Vector2(96, 110), PINS, 5)).toBe(KETTLE)
    expect(pickPin(new Vector2(96, 110), PINS, 1)).toBeUndefined()
    expect(pickPin(new Vector2(110, 129), PINS, 1)).toBeUndefined()
  })
})
