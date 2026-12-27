import {type PerspectiveCamera, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {lookDownOnVillage} from '../testing/look-down-on-village'
import {convertToCanvas} from './convert-to-canvas'
import {findWayIntoSight} from './find-way-into-sight'

const VIEWPORT = {width: 1200, height: 600}
const BESIDE_A_CARD = {
  viewport: VIEWPORT,
  padding: {left: 40, right: 356, top: 40, bottom: 40}
}

function buildStanding(x: number, z: number, height = 1) {
  return {foot: new Vector3(x, 0, z), top: new Vector3(x, height, z)}
}

function locateInPixels(point: Vector3, camera: PerspectiveCamera) {
  camera.updateMatrixWorld()
  return convertToCanvas(point.clone().project(camera), VIEWPORT)
}

describe('findWayIntoSight', () => {
  it('leaves the camera alone when the Building already stands clear', () => {
    expect(
      findWayIntoSight(buildStanding(0, 0), lookDownOnVillage(), BESIDE_A_CARD)
    ).toBeUndefined()
  })

  it.each([
    ['under the card', 25, 0],
    ['past the left edge', -60, 0],
    ['above the view', 0, -40],
    ['below the view', 0, 20],
    ['in the corner under the card', 25, 15]
  ])(
    'moves a Building %s clear of what covers it, and along the ground only',
    (_place, x, z) => {
      const camera = lookDownOnVillage()
      const building = buildStanding(x, z, 3)

      const way = findWayIntoSight(building, camera, BESIDE_A_CARD)

      if (way === undefined) throw new Error('The camera stays')
      expect(way.y).toBeCloseTo(0)
      camera.position.add(way)
      const foot = locateInPixels(building.foot, camera)
      const top = locateInPixels(building.top, camera)
      expect(foot.x).toBeGreaterThan(40)
      expect(foot.x).toBeLessThan(1200 - 356)
      expect(foot.y).toBeLessThan(600 - 40)
      expect(top.y).toBeGreaterThan(40)
    }
  )

  it('keeps the Building at its height on screen when only the side is covered', () => {
    const camera = lookDownOnVillage()
    const building = buildStanding(25, 0)
    const before = locateInPixels(building.foot, camera)

    const way = findWayIntoSight(building, camera, BESIDE_A_CARD)
    camera.position.add(way ?? new Vector3())

    expect(locateInPixels(building.foot, camera).y).toBeCloseTo(before.y)
  })
})
