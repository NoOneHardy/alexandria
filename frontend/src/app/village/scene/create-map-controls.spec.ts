import {Box3, PerspectiveCamera, type Vector2, Vector3} from 'three'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {convertToCanvas} from './convert-to-canvas'
import {createMapControls} from './create-map-controls'

const VILLAGE = new Box3(new Vector3(-30, 0, -10), new Vector3(30, 6, 10))
const FRAME = {
  viewport: {width: 1200, height: 600},
  padding: {left: 40, right: 70, top: 40, bottom: 36}
}
const SMALLER_FRAME = {...FRAME, viewport: {width: 600, height: 600}}
const PHONE_FRAME = {
  viewport: {width: 390, height: 760},
  padding: {left: 12, right: 12, top: 60, bottom: 12}
}

// Stands under a card at the right edge.
const COVERED = {foot: new Vector3(28, 0, 0), top: new Vector3(28, 2, 0)}
const FRAME_BESIDE_CARD = {...FRAME, padding: {...FRAME.padding, right: 356}}

const CANVAS_SIZE = {width: 1200, height: 600}
const MIDDLE = {clientX: 600, clientY: 300}

function openControls(prefersReducedMotion = true) {
  const camera = new PerspectiveCamera(32, 2, 0.1, 900)
  const onChange = vi.fn<() => void>()
  const canvas = document.createElement('canvas')
  // jsdom lays nothing out and captures no pointers, and the controls ask for
  // both.
  Object.defineProperties(canvas, {
    clientWidth: {value: CANVAS_SIZE.width},
    clientHeight: {value: CANVAS_SIZE.height},
    getBoundingClientRect: {
      value: () => new DOMRect(0, 0, CANVAS_SIZE.width, CANVAS_SIZE.height)
    },
    setPointerCapture: {value: () => undefined},
    releasePointerCapture: {value: () => undefined}
  })
  document.body.append(canvas)
  const controls = createMapControls(
    camera,
    canvas,
    onChange,
    () => prefersReducedMotion
  )
  // Where the camera looks at the ground.
  const readTarget = (): Vector3 => {
    const direction = camera.getWorldDirection(new Vector3())
    return camera.position
      .clone()
      .addScaledVector(direction, -camera.position.y / direction.y)
  }
  const measureDistance = (): number => camera.position.distanceTo(readTarget())
  const readDirection = (): Vector3 =>
    camera.getWorldDirection(new Vector3()).negate()
  const listCornersOnScreen = (): Vector3[] => {
    camera.updateMatrixWorld()
    return [VILLAGE.min, VILLAGE.max].flatMap(({x}) =>
      [VILLAGE.min, VILLAGE.max].map(({z}) =>
        new Vector3(x, 0, z).project(camera)
      )
    )
  }
  const locateInPixels = (point: Vector3): Vector2 => {
    camera.updateMatrixWorld()
    return convertToCanvas(point.clone().project(camera), CANVAS_SIZE)
  }
  const movePointer = (
    type: 'pointerdown' | 'pointermove' | 'pointerup',
    at: {clientX: number; clientY: number},
    pointer: PointerEventInit
  ): void => {
    canvas.dispatchEvent(
      new PointerEvent(type, {bubbles: true, pointerId: 1, ...at, ...pointer})
    )
  }
  const drag = (pointer: PointerEventInit): void => {
    const end = {clientX: MIDDLE.clientX + 150, clientY: MIDDLE.clientY + 60}
    movePointer('pointerdown', MIDDLE, pointer)
    movePointer('pointermove', end, pointer)
    movePointer('pointerup', end, pointer)
  }
  return {
    camera,
    canvas,
    controls,
    onChange,
    readTarget,
    measureDistance,
    readDirection,
    listCornersOnScreen,
    locateInPixels,
    movePointer,
    drag
  }
}

describe('createMapControls', () => {
  const opened: ReturnType<typeof openControls>[] = []

  function openTrackedControls(prefersReducedMotion = true) {
    const tracked = openControls(prefersReducedMotion)
    opened.push(tracked)
    return tracked
  }

  function openWholeVillage(prefersReducedMotion = true) {
    const tracked = openTrackedControls(prefersReducedMotion)
    tracked.controls.fitTo(FRAME)
    tracked.controls.setVillage(VILLAGE)
    return tracked
  }

  afterEach(() => {
    vi.useRealTimers()
    for (const {controls, canvas} of opened.splice(0)) {
      controls.dispose()
      canvas.remove()
    }
  })

  it.each([
    ['desktop', FRAME],
    ['phone', PHONE_FRAME]
  ])('shows the whole Village on a %s', (_screen, frame) => {
    const {camera, controls, listCornersOnScreen, onChange} =
      openTrackedControls()
    camera.aspect = frame.viewport.width / frame.viewport.height
    camera.updateProjectionMatrix()

    controls.fitTo(frame)
    controls.setVillage(VILLAGE)

    for (const corner of listCornersOnScreen()) {
      expect(Math.abs(corner.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(corner.y)).toBeLessThanOrEqual(1)
    }
    expect(onChange).toHaveBeenCalled()
  })

  it.each([
    ['desktop', FRAME],
    ['phone', PHONE_FRAME]
  ])('looks at a wide Village from the front on a %s', (_screen, frame) => {
    const {controls, readDirection} = openTrackedControls()

    controls.fitTo(frame)
    controls.setVillage(VILLAGE)

    const towardsCamera = readDirection()
    expect(towardsCamera.x).toBeCloseTo(0)
    expect(towardsCamera.z).toBeGreaterThan(0.5)
  })

  it('stays far enough from a Village of one Building to show it small', () => {
    const {controls, measureDistance, readTarget} = openTrackedControls()
    controls.fitTo(FRAME)

    controls.setVillage(
      new Box3(new Vector3(-1.5, 0, -1.5), new Vector3(1.5, 0.4, 1.5))
    )

    expect(measureDistance()).toBeCloseTo(30)
    expect(readTarget().length()).toBeLessThan(1.5)
  })

  it('zooms in and out by button, towards the middle of the view', () => {
    const {controls, measureDistance, readTarget} = openWholeVillage()
    const whole = measureDistance()
    const target = readTarget()

    controls.zoom(0.5)

    expect(measureDistance()).toBeCloseTo(whole * 0.5)
    expect(readTarget().distanceTo(target)).toBeCloseTo(0)

    controls.zoom(1.5)

    expect(measureDistance()).toBeCloseTo(whole * 0.75)
  })

  it('never turns the Village while it zooms', () => {
    const {controls, readDirection} = openTrackedControls()
    controls.fitTo(FRAME)
    controls.setVillage(VILLAGE)
    const direction = readDirection()

    controls.zoom(0.5)
    controls.zoom(3)

    expect(readDirection().distanceTo(direction)).toBeCloseTo(0)
  })

  it.each([
    ['the left button', {pointerType: 'mouse', button: 0}],
    ['the right button', {pointerType: 'mouse', button: 2}],
    ['one finger', {pointerType: 'touch'}]
  ] as const)(
    'moves the Village under a drag with %s, and never turns it',
    (_pointer, pointer) => {
      const {controls, drag, readDirection, readTarget} = openWholeVillage()
      controls.zoom(0.5)
      const direction = readDirection()
      const target = readTarget()

      drag(pointer)

      expect(readTarget().distanceTo(target)).toBeGreaterThan(1)
      expect(readDirection().distanceTo(direction)).toBeCloseTo(0)
    }
  )

  it.each([
    ['Ctrl', {ctrlKey: true}],
    ['Shift', {shiftKey: true}],
    ['the Meta key', {metaKey: true}]
  ])('never turns the Village under a drag with %s held', (_key, key) => {
    const {controls, drag, readDirection} = openWholeVillage()
    controls.zoom(0.5)
    const direction = readDirection()

    drag({pointerType: 'mouse', button: 0, ...key})
    drag({pointerType: 'mouse', button: 2, ...key})

    expect(readDirection().distanceTo(direction)).toBeCloseTo(0)
  })

  it('keeps the middle of the view inside the Village, however far it is dragged', () => {
    const {controls, drag, readTarget} = openWholeVillage()
    controls.zoom(0.5)

    for (let drags = 0; drags < 40; drags++) {
      drag({pointerType: 'mouse', button: 0})
    }

    const target = readTarget()
    expect(target.x).toBeCloseTo(VILLAGE.min.x)
    expect(target.z).toBeCloseTo(VILLAGE.min.z)
  })

  it('never turns the Village when two fingers turn on it', () => {
    const {controls, movePointer, readDirection} = openWholeVillage()
    controls.zoom(0.5)
    const direction = readDirection()
    const thumb = {pointerType: 'touch', pointerId: 1}
    const finger = {pointerType: 'touch', pointerId: 2}

    movePointer('pointerdown', {clientX: 500, clientY: 300}, thumb)
    movePointer('pointerdown', {clientX: 700, clientY: 300}, finger)
    movePointer('pointermove', {clientX: 600, clientY: 200}, thumb)
    movePointer('pointermove', {clientX: 600, clientY: 400}, finger)
    movePointer('pointerup', {clientX: 600, clientY: 200}, thumb)
    movePointer('pointerup', {clientX: 600, clientY: 400}, finger)

    expect(readDirection().distanceTo(direction)).toBeCloseTo(0)
  })

  it.each([
    [
      'a drag',
      ({drag}: ReturnType<typeof openControls>) => {
        drag({pointerType: 'mouse', button: 0})
      }
    ],
    [
      'the wheel',
      ({canvas}: ReturnType<typeof openControls>) => {
        canvas.dispatchEvent(
          new WheelEvent('wheel', {...MIDDLE, deltaY: -300, bubbles: true})
        )
      }
    ]
  ])(
    'stops showing the whole Village after %s, so that the screen can change without moving the view back',
    (_gesture, moveOrZoom) => {
      const tracked = openWholeVillage()
      moveOrZoom(tracked)
      const distance = tracked.measureDistance()
      const target = tracked.readTarget()

      tracked.controls.fitTo(SMALLER_FRAME)

      expect(tracked.measureDistance()).toBeCloseTo(distance)
      expect(tracked.readTarget().distanceTo(target)).toBeCloseTo(0)
    }
  )

  it('zooms in no closer than a few Buildings fill the view', () => {
    const {controls, measureDistance} = openTrackedControls()
    controls.fitTo(FRAME)
    controls.setVillage(VILLAGE)

    for (let press = 0; press < 30; press++) controls.zoom(0.7)

    expect(measureDistance()).toBeCloseTo(8)
  })

  it('zooms out only a little further than the whole Village', () => {
    const {controls, measureDistance} = openTrackedControls()
    controls.fitTo(FRAME)
    controls.setVillage(VILLAGE)
    const whole = measureDistance()

    for (let press = 0; press < 30; press++) controls.zoom(1.43)

    expect(measureDistance()).toBeCloseTo(whole * 1.15)
  })

  it('keeps showing the whole Village when the screen changes, until the person zooms', () => {
    const {controls, measureDistance} = openTrackedControls()
    controls.fitTo(FRAME)
    controls.setVillage(VILLAGE)
    const whole = measureDistance()

    controls.fitTo(SMALLER_FRAME)

    const wholeOnSmallerScreen = measureDistance()
    expect(wholeOnSmallerScreen).toBeGreaterThan(whole * 1.5)

    controls.zoom(0.5)
    controls.fitTo(FRAME)

    expect(measureDistance()).toBeCloseTo(wholeOnSmallerScreen * 0.5)
  })

  it('shows the whole Village again on request', () => {
    const {controls, measureDistance, readTarget} = openWholeVillage()
    const whole = measureDistance()
    const target = readTarget()
    controls.zoom(0.5)

    controls.showWhole()

    expect(measureDistance()).toBeCloseTo(whole)
    expect(readTarget().distanceTo(target)).toBeCloseTo(0)
  })

  it('shows the whole Village once the canvas has a size', () => {
    const {controls, listCornersOnScreen} = openTrackedControls()
    controls.setVillage(VILLAGE)

    controls.fitTo(FRAME)

    for (const corner of listCornersOnScreen()) {
      expect(Math.abs(corner.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(corner.y)).toBeLessThanOrEqual(1)
    }
  })

  it('lets the person zoom back out to the whole Village after the screen changed', () => {
    const {controls, measureDistance} = openTrackedControls()
    controls.fitTo(FRAME)
    controls.setVillage(VILLAGE)
    const whole = measureDistance()
    controls.zoom(0.5)

    controls.fitTo(SMALLER_FRAME)
    for (let press = 0; press < 30; press++) controls.zoom(1.43)

    expect(measureDistance()).toBeGreaterThan(whole * 1.5)
  })

  it('zooms in towards a point, and out from the middle of the view', () => {
    const {controls, readTarget} = openWholeVillage()
    const building = new Vector3(20, 0, 5)
    const wayBefore = readTarget().distanceTo(building)

    controls.zoom(0.7, building)

    expect(readTarget().distanceTo(building)).toBeCloseTo(wayBefore * 0.4)
    const target = readTarget()

    controls.zoom(1.43, building)

    expect(readTarget().distanceTo(target)).toBeCloseTo(0)
  })

  it('keeps a part of the Village in view when its Buildings change', () => {
    const {controls, measureDistance, readTarget} = openWholeVillage()
    controls.zoom(0.5)
    const distance = measureDistance()
    const target = readTarget()

    controls.setVillage(VILLAGE.clone().expandByScalar(5))

    expect(measureDistance()).toBeCloseTo(distance)
    expect(readTarget().distanceTo(target)).toBeCloseTo(0)
  })

  it('stays where it is for a Building that stands clear', () => {
    const {camera, controls} = openWholeVillage()
    const position = camera.position.clone()

    controls.moveIntoSight(
      {foot: new Vector3(0, 0, 0), top: new Vector3(0, 2, 0)},
      FRAME_BESIDE_CARD
    )

    expect(camera.position.distanceTo(position)).toBe(0)
  })

  it('moves a covered Building into sight, and back to the whole Village', () => {
    const {camera, controls, locateInPixels, measureDistance} =
      openWholeVillage()
    const position = camera.position.clone()

    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)

    expect(locateInPixels(COVERED.foot).x).toBeLessThan(1200 - 356)

    controls.moveBack(FRAME)

    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
    const whole = measureDistance()
    controls.fitTo(SMALLER_FRAME)
    expect(measureDistance()).toBeGreaterThan(whole * 1.5)
  })

  it('moves back to where it was before the first of several Buildings', () => {
    const {camera, controls} = openWholeVillage()
    controls.zoom(0.5)
    const position = camera.position.clone()
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)

    controls.moveIntoSight(
      {foot: new Vector3(-29, 0, 9), top: new Vector3(-29, 2, 9)},
      FRAME_BESIDE_CARD
    )
    controls.moveBack(FRAME)

    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
  })

  it('stays where the person has moved it since', () => {
    const {camera, controls, drag} = openWholeVillage()
    controls.zoom(0.5)
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    drag({pointerType: 'mouse', button: 0})
    const position = camera.position.clone()

    controls.moveBack(FRAME)

    expect(camera.position.distanceTo(position)).toBe(0)
  })

  it('stays where a button has zoomed since', () => {
    const {camera, controls} = openWholeVillage()
    controls.zoom(0.5)
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    controls.zoom(0.7)
    const position = camera.position.clone()

    controls.moveBack(FRAME)

    expect(camera.position.distanceTo(position)).toBe(0)
  })

  it('does not jump under a small drag after a Building at the edge was moved into sight', () => {
    const {camera, controls, drag} = openWholeVillage()
    controls.moveIntoSight(
      {foot: new Vector3(60, 0, 0), top: new Vector3(60, 2, 0)},
      FRAME_BESIDE_CARD
    )
    const {x} = camera.position

    drag({pointerType: 'mouse', button: 0})

    // Dragging 150 px to the right moves the camera left by about as much as
    // the Building beside the card shifts, not back into the Village.
    expect(x - camera.position.x).toBeLessThan(12)
  })

  it('moves back also after a press that slipped a little', () => {
    const {camera, controls, movePointer} = openWholeVillage()
    controls.zoom(0.5)
    const position = camera.position.clone()
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    const mouse = {pointerType: 'mouse', button: 0}
    const slipped = {clientX: MIDDLE.clientX + 3, clientY: MIDDLE.clientY}
    movePointer('pointerdown', MIDDLE, mouse)
    movePointer('pointermove', slipped, mouse)
    movePointer('pointerup', slipped, mouse)

    controls.moveBack(FRAME)

    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
  })

  it('shows the view of the last visit again, and still moves back from it', () => {
    const first = openWholeVillage()
    first.controls.zoom(0.5)
    const before = first.camera.position.clone()
    first.controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    const view = first.controls.readView()

    const next = openWholeVillage()
    next.controls.showView(view)

    expect(next.camera.position.distanceTo(first.camera.position)).toBeCloseTo(
      0
    )

    next.controls.moveBack(FRAME)

    expect(next.camera.position.distanceTo(before)).toBeCloseTo(0)
  })

  it('shows the whole Village again when the last visit did, also on another screen', () => {
    const {controls} = openWholeVillage()
    const view = controls.readView()
    const next = openTrackedControls()
    next.controls.fitTo(SMALLER_FRAME)
    next.controls.setVillage(VILLAGE)
    const whole = next.measureDistance()

    next.controls.showView(view)

    expect(next.measureDistance()).toBeCloseTo(whole)
  })

  it('comes back to exactly the same view of the whole Village, whatever lies over it now', () => {
    const first = openWholeVillage()
    const view = first.controls.readView()
    const next = openTrackedControls()
    next.controls.fitTo(FRAME_BESIDE_CARD)
    next.controls.setVillage(VILLAGE)

    next.controls.showView(view)
    next.controls.fitTo(FRAME_BESIDE_CARD)

    expect(next.camera.position.distanceTo(first.camera.position)).toBeCloseTo(
      0
    )
  })

  it('shows the whole Village again when it has grown since the last visit', () => {
    const first = openWholeVillage()
    const view = first.controls.readView()
    const next = openTrackedControls()
    next.controls.fitTo(FRAME)
    next.controls.setVillage(VILLAGE.clone().expandByScalar(20))
    const whole = next.measureDistance()

    next.controls.showView(view)

    expect(next.measureDistance()).toBeCloseTo(whole)
    expect(whole).toBeGreaterThan(first.measureDistance())
  })

  it('glides to a covered Building, and a press on the way stops it', () => {
    vi.useFakeTimers()
    const {camera, controls, locateInPixels, movePointer} =
      openWholeVillage(false)
    const position = camera.position.clone()
    const mouse = {pointerType: 'mouse', button: 0}

    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)

    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
    vi.advanceTimersByTime(200)
    expect(camera.position.distanceTo(position)).toBeGreaterThan(0)
    movePointer('pointerdown', MIDDLE, mouse)
    const stopped = camera.position.clone()
    vi.advanceTimersByTime(1000)
    expect(camera.position.distanceTo(stopped)).toBe(0)
    expect(locateInPixels(COVERED.foot).x).toBeGreaterThan(1200 - 356 - 49)
    movePointer('pointerup', MIDDLE, mouse)

    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    vi.advanceTimersByTime(1000)

    expect(locateInPixels(COVERED.foot).x).toBeLessThan(1200 - 356 - 49)
  })

  it('remembers where it glides to, not where it is on the way', () => {
    vi.useFakeTimers()
    const {camera, controls} = openWholeVillage(false)
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    const {position} = controls.readView()

    expect(camera.position.distanceTo(position)).toBeGreaterThan(1)
    vi.advanceTimersByTime(1000)
    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
  })

  it('still knows the way back after a press has stopped it on the way', () => {
    vi.useFakeTimers()
    const {camera, controls, movePointer} = openWholeVillage(false)
    controls.zoom(0.5)
    const position = camera.position.clone()
    const mouse = {pointerType: 'mouse', button: 0}
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    vi.advanceTimersByTime(1000)

    controls.moveBack(FRAME)
    vi.advanceTimersByTime(100)
    movePointer('pointerdown', MIDDLE, mouse)
    movePointer('pointerup', MIDDLE, mouse)
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    vi.advanceTimersByTime(1000)
    controls.moveBack(FRAME)
    vi.advanceTimersByTime(1000)

    expect(camera.position.distanceTo(position)).toBeCloseTo(0)
  })

  it('knows on the way back to the whole Village that it shows it, and follows the screen', () => {
    vi.useFakeTimers()
    const {controls, measureDistance} = openWholeVillage(false)
    const whole = measureDistance()
    controls.moveIntoSight(COVERED, FRAME_BESIDE_CARD)
    vi.advanceTimersByTime(1000)

    controls.moveBack(FRAME)
    vi.advanceTimersByTime(100)

    expect(controls.readView().showsWhole).toBe(true)
    controls.fitTo(SMALLER_FRAME)
    expect(measureDistance()).toBeGreaterThan(whole * 1.5)
  })
})
