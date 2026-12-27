import {Vector2} from 'three'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {listenForPresses} from './listen-for-presses'

describe('listenForPresses', () => {
  const onHover = vi.fn<Parameters<typeof listenForPresses>[1]['onHover']>()
  const onPress = vi.fn<Parameters<typeof listenForPresses>[1]['onPress']>()
  let canvas: HTMLCanvasElement

  beforeEach(() => {
    vi.clearAllMocks()
    canvas = document.createElement('canvas')
    listenForPresses(canvas, {onHover, onPress})
  })

  function movePointer(
    type: string,
    x: number,
    pointer: PointerEventInit = {}
  ) {
    const event = new PointerEvent(type, {
      pointerType: 'mouse',
      button: 0,
      ...pointer
    })
    // jsdom lays nothing out, so it leaves the offset at 0.
    Object.defineProperties(event, {offsetX: {value: x}, offsetY: {value: 0}})
    canvas.dispatchEvent(event)
  }

  it.each([
    ['mouse', 4],
    ['touch', 9]
  ])('takes a %s that slips up to %i px for a press', (pointerType, slip) => {
    movePointer('pointerdown', 100, {pointerType})
    movePointer('pointerup', 100 + slip, {pointerType})
    expect(onPress).toHaveBeenCalledOnce()
    expect(onPress.mock.lastCall?.[0]).toEqual(new Vector2(100 + slip, 0))

    movePointer('pointerdown', 100, {pointerType})
    movePointer('pointerup', 101 + slip, {pointerType})
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('reaches further beside a pin and a Building with a finger', () => {
    movePointer('pointerdown', 100)
    movePointer('pointerup', 100)
    movePointer('pointerdown', 100, {pointerType: 'touch'})
    movePointer('pointerup', 100, {pointerType: 'touch'})

    expect(onPress.mock.calls.map(([, reach]) => reach)).toEqual([
      {besidePin: 1, besideBuilding: 9},
      {besidePin: 5, besideBuilding: 26}
    ])
  })

  it('takes neither a pinch nor another button for a press', () => {
    movePointer('pointerdown', 100, {pointerType: 'touch'})
    movePointer('pointerdown', 200, {pointerType: 'touch'})
    movePointer('pointerup', 200, {pointerType: 'touch'})
    movePointer('pointerup', 100, {pointerType: 'touch'})
    movePointer('pointerdown', 100, {button: 2})
    movePointer('pointerup', 100, {button: 2})

    expect(onPress).not.toHaveBeenCalled()
  })

  it('keeps the click that follows a tap from what the tap has opened under the finger', () => {
    const lifted = new Event('touchend', {cancelable: true})

    canvas.dispatchEvent(lifted)

    expect(lifted.defaultPrevented).toBe(true)
  })

  it('hovers with a mouse that is not pressed, until it leaves', () => {
    movePointer('pointermove', 100)
    expect(onHover).toHaveBeenLastCalledWith(new Vector2(100, 0))

    movePointer('pointerdown', 100)
    expect(onHover).toHaveBeenLastCalledWith(undefined)
    movePointer('pointermove', 102)
    expect(onHover).toHaveBeenLastCalledWith(undefined)
    movePointer('pointerup', 102)

    movePointer('pointermove', 110)
    movePointer('pointerleave', 110)
    expect(onHover).toHaveBeenLastCalledWith(undefined)
  })

  it('never hovers with a finger', () => {
    movePointer('pointermove', 100, {pointerType: 'touch'})

    expect(onHover).not.toHaveBeenCalled()
  })
})
