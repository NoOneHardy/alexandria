import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {lookDownOnVillage} from '../testing/look-down-on-village'
import {placePins} from './place-pins'

const NEAR = buildTestBuilding('near', 'house', 0, 5)
const FAR = buildTestBuilding('far', 'house', 0, -5)
const DESKTOP = {width: 1200, height: 600}

describe('placePins', () => {
  it('stands a pin on the middle of a Building, higher on a higher one', () => {
    const [low] = placePins(
      [NEAR],
      new Map([[NEAR, 1]]),
      lookDownOnVillage(),
      DESKTOP
    )
    const [high] = placePins(
      [NEAR],
      new Map([[NEAR, 6]]),
      lookDownOnVillage(),
      DESKTOP
    )

    expect(low).toMatchObject({building: NEAR, left: 589, width: 22})
    expect(high?.top).toBeLessThan((low?.top ?? 0) - 20)
  })

  it('stands a pin above the ground while the model of its Building is loading', () => {
    const place = (heights: Map<typeof NEAR, number>) =>
      placePins([NEAR], heights, lookDownOnVillage(), DESKTOP)[0]

    expect(place(new Map())?.top).toBe(place(new Map([[NEAR, 1]]))?.top)
  })

  it('lets the pin of a nearer Building lie over one further away', () => {
    const pins = placePins([NEAR, FAR], new Map(), lookDownOnVillage(), DESKTOP)

    expect(pins.map(({building}) => building)).toEqual([FAR, NEAR])
  })

  it('makes the pins smaller on a phone', () => {
    const [pin] = placePins([NEAR], new Map(), lookDownOnVillage(), {
      width: 390,
      height: 700
    })

    expect(pin).toMatchObject({width: 16, height: 20})
  })

  it('leaves out a Building behind the camera', () => {
    const behind = buildTestBuilding('behind', 'house', 0, 200)

    expect(
      placePins([behind], new Map(), lookDownOnVillage(), DESKTOP)
    ).toEqual([])
  })
})
