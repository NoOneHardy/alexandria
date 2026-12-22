import {Box3, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {ROAD_WIDTHS} from './road-widths'
import {buildPath} from './build-path'

function measurePath(...args: Parameters<typeof buildPath>): Box3 {
  const geometry = buildPath(...args)
  geometry.computeBoundingBox()
  return geometry.boundingBox ?? new Box3()
}

describe('buildPath', () => {
  it('lays a strip flat on the ground from one end to the other', () => {
    const bounds = measurePath({from: {x: 0, z: 0}, to: {x: 18, z: 0}}, 1.1)

    expect(bounds.min.x).toBeLessThanOrEqual(0)
    expect(bounds.max.x).toBeGreaterThanOrEqual(18)
    expect(bounds.min.y).toBeGreaterThanOrEqual(0)
    expect(bounds.max.y).toBeLessThan(0.1)
  })

  it('keeps the strip narrower than a plot so it runs between Buildings', () => {
    const size = measurePath(
      {from: {x: 6, z: -9}, to: {x: 6, z: 9}},
      Math.max(...Object.values(ROAD_WIDTHS))
    ).getSize(new Vector3())

    expect(size.x).toBeLessThan(1.5)
    expect(size.z).toBeGreaterThanOrEqual(18)
  })

  it('turns the strip to follow its segment', () => {
    const bounds = measurePath({from: {x: 0, z: 18}, to: {x: 0, z: 0}}, 1.1)

    expect(bounds.min.z).toBeLessThanOrEqual(0)
    expect(bounds.max.z).toBeGreaterThanOrEqual(18)
    expect(bounds.getCenter(new Vector3()).x).toBeCloseTo(0)
  })
})
