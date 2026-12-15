import {
  type BuildingForm,
  buildingFormSchema
} from '@alexandria/common/building-form-schema'
import {Box3, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {BuildingModel} from '../models/building-model'
import type {BuildingPart} from '../models/building-part'
import {buildBrick} from './build-brick'
import {buildBuildingModel} from './build-building-model'
import {buildConstructionSite} from './build-construction-site'
import {buildHouse} from './build-house'
import {buildHut} from './build-hut'
import {buildMansion} from './build-mansion'
import {buildScenery} from './build-scenery'
import {buildSkyscraper} from './build-skyscraper'
import {buildSupermarket} from './build-supermarket'
import {buildTowerComplex} from './build-tower-complex'

function measureModel(model: BuildingModel): Box3 {
  const bounds = new Box3()
  for (const geometry of model.values()) {
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  return bounds
}

function measureVolume(model: BuildingModel): number {
  const {x, y, z} = measureModel(model).getSize(new Vector3())
  return x * y * z
}

function countModelVertices(model: BuildingModel): number {
  return [...model.values()].reduce(
    (sum, geometry) => sum + geometry.getAttribute('position').count,
    0
  )
}

function countPartVertices(parts: BuildingPart[]): number {
  return parts.reduce(
    (sum, [, geometry]) =>
      sum + (geometry.index ?? geometry.getAttribute('position')).count,
    0
  )
}

describe('buildBuildingModel', () => {
  it.each<[BuildingForm, () => BuildingPart[]]>([
    ['brick', buildBrick],
    ['construction-site', buildConstructionSite],
    ['hut', buildHut],
    ['house', buildHouse],
    ['mansion', buildMansion],
    ['supermarket', buildSupermarket],
    ['skyscraper', buildSkyscraper],
    ['tower-complex', buildTowerComplex],
    ['scenery', buildScenery]
  ])('serves a %s from its own builder', (form, build) => {
    const parts = build()

    expect(countModelVertices(buildBuildingModel(form))).toBe(
      countPartVertices(parts)
    )
    expect(new Set(buildBuildingModel(form).keys())).toEqual(
      new Set(parts.map(([slot]) => slot))
    )
  })

  it.each(buildingFormSchema.options)(
    'builds a %s with a body to tint and finished neutral parts',
    (form) => {
      const model = buildBuildingModel(form)

      expect(model.get('body')?.getAttribute('position').count).toBeGreaterThan(
        0
      )
      expect([...model.keys()].length).toBeGreaterThan(1)
    }
  )

  it.each(buildingFormSchema.options)(
    'stands a %s on the ground within its plot',
    (form) => {
      const bounds = measureModel(buildBuildingModel(form))

      expect(bounds.min.y).toBeCloseTo(0)
      expect(bounds.min.x).toBeGreaterThanOrEqual(-1.5)
      expect(bounds.max.x).toBeLessThanOrEqual(1.5)
      expect(bounds.min.z).toBeGreaterThanOrEqual(-1.5)
      expect(bounds.max.z).toBeLessThanOrEqual(1.5)
    }
  )

  it('serves every form a model of its own', () => {
    const shapes = buildingFormSchema.options.map((form) => {
      const model = buildBuildingModel(form)
      const size = measureModel(model).getSize(new Vector3())
      const vertices = countModelVertices(model)
      return JSON.stringify([
        ...size.toArray().map((side) => side.toFixed(2)),
        vertices
      ])
    })

    expect(new Set(shapes).size).toBe(buildingFormSchema.options.length)
  })

  it.each<BuildingForm[]>([
    ['hut', 'house', 'mansion'],
    ['supermarket', 'skyscraper', 'tower-complex']
  ])('builds each stage grander than the one before: %s, %s, %s', (...line) => {
    const volumes = line.map((form) => measureVolume(buildBuildingModel(form)))

    expect(volumes).toEqual([...volumes].sort((a, b) => a - b))
    expect(new Set(volumes).size).toBe(volumes.length)
  })

  it('builds the tall forms taller as they grow', () => {
    const heights = (['skyscraper', 'tower-complex'] as const).map(
      (form) => measureModel(buildBuildingModel(form)).max.y
    )

    expect(heights[1]).toBeGreaterThan(heights[0] ?? Infinity)
  })
})
