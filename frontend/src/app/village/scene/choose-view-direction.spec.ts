import {describe, expect, it} from 'vitest'
import {chooseViewDirection} from './choose-view-direction'

const WIDE_GROUND = {x: 60, z: 20}
const SQUARE_GROUND = {x: 30, z: 30}
const DESKTOP = {width: 1280, height: 660}
const PHONE = {width: 390, height: 760}

describe('chooseViewDirection', () => {
  it('looks from the south, from above', () => {
    expect(chooseViewDirection(WIDE_GROUND, DESKTOP)).toMatchObject({
      x: 0,
      y: 1.25,
      z: 1
    })
    expect(chooseViewDirection(SQUARE_GROUND, PHONE)).toMatchObject({
      x: 0,
      y: 1.25,
      z: 1
    })
  })

  it('looks along a wide Village on an upright screen, so that it fills the height', () => {
    const direction = chooseViewDirection(WIDE_GROUND, PHONE)

    expect(direction.x).toBeGreaterThan(0)
    expect(direction.z).toBeCloseTo(0)
    expect(direction.y).toBeGreaterThan(direction.x)
  })
})
