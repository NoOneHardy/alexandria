import {PerspectiveCamera, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {frameVillage} from './frame-village'

const VIEWPORT = {width: 1200, height: 600}
const PADDING = {left: 40, right: 70, top: 40, bottom: 36}
const FROM_THE_SOUTH = new Vector3(0, 1.25, 1)
const WIDE_VILLAGE = [
  new Vector3(-30, 0, -6),
  new Vector3(30, 0, -6),
  new Vector3(-30, 0, 6),
  new Vector3(30, 0, 6),
  new Vector3(0, 9, 0)
]
const DEEP_VILLAGE = WIDE_VILLAGE.map(({x, y, z}) => new Vector3(z, y, x))

function locateOnScreen(
  points: Vector3[],
  viewport = VIEWPORT
): {x: number; y: number}[] {
  const camera = new PerspectiveCamera(
    32,
    viewport.width / viewport.height,
    0.1,
    900
  )
  const {position, target} = frameVillage(points, FROM_THE_SOUTH, camera, {
    viewport,
    padding: PADDING
  })
  camera.position.copy(position)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  return points.map((point) => {
    const onScreen = point.clone().project(camera)
    return {
      x: ((onScreen.x + 1) / 2) * viewport.width,
      y: ((1 - onScreen.y) / 2) * viewport.height
    }
  })
}

describe('frameVillage', () => {
  it.each([
    ['wide', WIDE_VILLAGE],
    ['deep', DEEP_VILLAGE]
  ])(
    'shows every point of a %s Village inside the padding',
    (_shape, points) => {
      for (const {x, y} of locateOnScreen(points)) {
        expect(x).toBeGreaterThanOrEqual(PADDING.left - 0.01)
        expect(x).toBeLessThanOrEqual(VIEWPORT.width - PADDING.right + 0.01)
        expect(y).toBeGreaterThanOrEqual(PADDING.top - 0.01)
        expect(y).toBeLessThanOrEqual(VIEWPORT.height - PADDING.bottom + 0.01)
      }
    }
  )

  it('comes as close as the width of a wide Village allows', () => {
    const across = locateOnScreen(WIDE_VILLAGE).map(({x}) => x)

    expect(Math.min(...across)).toBeCloseTo(PADDING.left, 3)
    expect(Math.max(...across)).toBeCloseTo(VIEWPORT.width - PADDING.right, 3)
  })

  it('comes as close as the height of a deep Village allows', () => {
    const down = locateOnScreen(DEEP_VILLAGE).map(({y}) => y)

    expect(Math.min(...down)).toBeCloseTo(PADDING.top, 3)
    expect(Math.max(...down)).toBeCloseTo(VIEWPORT.height - PADDING.bottom, 3)
  })

  it('looks at the ground from the direction it was given', () => {
    const camera = new PerspectiveCamera(32, 2, 0.1, 900)

    const {position, target} = frameVillage(
      WIDE_VILLAGE,
      FROM_THE_SOUTH,
      camera,
      {viewport: VIEWPORT, padding: PADDING}
    )

    expect(target.y).toBeCloseTo(0)
    const towardsCamera = position.clone().sub(target).normalize()
    const expected = FROM_THE_SOUTH.clone().normalize()
    expect(towardsCamera.x).toBeCloseTo(expected.x)
    expect(towardsCamera.y).toBeCloseTo(expected.y)
    expect(towardsCamera.z).toBeCloseTo(expected.z)
  })
})
