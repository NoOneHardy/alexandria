import {Vector2} from 'three'
import type {PressReach} from '../models/press-reach'
import {PRESS_TOLERANCE_PX} from './press-tolerance'

/** Tells presses from drags and pinches, which move the camera. */
export function listenForPresses(
  canvas: HTMLCanvasElement,
  {
    onHover,
    onPress
  }: {
    /** Undefined once the pointer is gone or pressed. A finger never hovers. */
    onHover: (point: Vector2 | undefined) => void
    onPress: (point: Vector2, reach: PressReach) => void
  }
): () => void {
  const abort = new AbortController()
  const options = {signal: abort.signal}
  // Where the one pointer that may still press went down. A second pointer, as
  // in a pinch, turns the press into a camera gesture.
  let pressedAt: Vector2 | undefined
  let pressedPointers = 0

  const forgetPointer = (): void => {
    pressedAt = undefined
    pressedPointers = 0
    onHover(undefined)
  }
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      pressedPointers++
      const mayPress = pressedPointers === 1 && event.button === 0
      pressedAt = mayPress ? readOffset(event) : undefined
      onHover(undefined)
    },
    options
  )
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || pressedPointers > 0) return
      onHover(readOffset(event))
    },
    options
  )
  canvas.addEventListener(
    'pointerup',
    (event) => {
      const startedAt = pressedAt
      pressedAt = undefined
      pressedPointers = Math.max(0, pressedPointers - 1)
      const releasedAt = readOffset(event)
      const {slip, ...reach} =
        PRESS_TOLERANCE_PX[event.pointerType === 'touch' ? 'touch' : 'mouse']
      if (startedAt === undefined) return
      if (startedAt.distanceTo(releasedAt) <= slip) onPress(releasedAt, reach)
    },
    options
  )
  // The browser sends a click after a tap. By then the card of the Building may
  // lie under the finger, and the click would open the Idea.
  canvas.addEventListener(
    'touchend',
    (event) => {
      event.preventDefault()
    },
    {...options, passive: false}
  )
  canvas.addEventListener('pointercancel', forgetPointer, options)
  canvas.addEventListener('pointerleave', forgetPointer, options)
  return () => {
    abort.abort()
  }
}

function readOffset({offsetX, offsetY}: PointerEvent): Vector2 {
  return new Vector2(offsetX, offsetY)
}
