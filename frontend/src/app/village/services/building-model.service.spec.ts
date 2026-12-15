import {TestBed} from '@angular/core/testing'
import {
  type BuildingForm,
  buildingFormSchema
} from '@alexandria/common/building-form-schema'
import {Box3, Vector3} from 'three'
import {beforeEach, describe, expect, it} from 'vitest'
import type {BuildingModel} from '../models/building-model'
import {BuildingModelService} from './building-model.service'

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

describe('BuildingModelService', () => {
  let models: BuildingModelService

  beforeEach(() => {
    models = TestBed.inject(BuildingModelService)
  })

  it.each(buildingFormSchema.options)(
    'builds a %s with a body to tint and finished neutral parts',
    (form) => {
      const model = models.buildModel(form)

      expect(model.get('body')?.getAttribute('position').count).toBeGreaterThan(
        0
      )
      expect([...model.keys()].length).toBeGreaterThan(1)
    }
  )

  it.each(buildingFormSchema.options)(
    'stands a %s on the ground within its plot',
    (form) => {
      const bounds = measureModel(models.buildModel(form))

      expect(bounds.min.y).toBeCloseTo(0)
      expect(bounds.min.x).toBeGreaterThanOrEqual(-1.5)
      expect(bounds.max.x).toBeLessThanOrEqual(1.5)
      expect(bounds.min.z).toBeGreaterThanOrEqual(-1.5)
      expect(bounds.max.z).toBeLessThanOrEqual(1.5)
    }
  )

  it('serves every form a model of its own', () => {
    const shapes = buildingFormSchema.options.map((form) => {
      const model = models.buildModel(form)
      const size = measureModel(model).getSize(new Vector3())
      const vertices = [...model.values()].reduce(
        (sum, geometry) => sum + geometry.getAttribute('position').count,
        0
      )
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
    const volumes = line.map((form) => measureVolume(models.buildModel(form)))

    expect(volumes).toEqual([...volumes].sort((a, b) => a - b))
    expect(new Set(volumes).size).toBe(volumes.length)
  })

  it('builds the tall forms taller as they grow', () => {
    const heights = (['skyscraper', 'tower-complex'] as const).map(
      (form) => measureModel(models.buildModel(form)).max.y
    )

    expect(heights[1]).toBeGreaterThan(heights[0] ?? Infinity)
  })
})
