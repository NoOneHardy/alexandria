import {Box3, PerspectiveCamera, Vector3} from 'three'
import {afterEach, describe, expect, it, vi} from 'vitest'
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

const CANVAS_SIZE = {width: 1200, height: 600}
const MIDDLE = {clientX: 600, clientY: 300}

function openControls() {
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
  const controls = createMapControls(camera, canvas, onChange)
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
    movePointer,
    drag
  }
}

describe('createMapControls', () => {
  const opened: ReturnType<typeof openControls>[] = []

  function openTrackedControls() {
    const tracked = openControls()
    opened.push(tracked)
    return tracked
  }

  function openWholeVillage() {
    const tracked = openTrackedControls()
    tracked.controls.fitTo(FRAME)
    tracked.controls.setVillage(VILLAGE)
    return tracked
  }

  afterEach(() => {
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
})
