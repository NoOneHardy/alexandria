import {
  type BuildingForm,
  buildingFormSchema
} from '@alexandria/common/building-form-schema'
import {Box3, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {BuildingModel} from '../models/building-model'
import type {BuildingPart} from '../models/building-part'
import {buildBuildingModel} from './build-building-model'
import {VARIANT_BUILDERS} from './variant-builders'

const VARIANTS = buildingFormSchema.options.flatMap((form) =>
  VARIANT_BUILDERS[form].map((buildParts, index) => ({form, index, buildParts}))
)

function measureModel(model: BuildingModel): Box3 {
  const bounds = new Box3()
  for (const geometry of model.values()) {
    geometry.computeBoundingBox()
    if (geometry.boundingBox !== null) bounds.union(geometry.boundingBox)
  }
  return bounds
}

function measureParts(parts: BuildingPart[]): Box3 {
  const bounds = new Box3()
  for (const [, geometry] of parts) {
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

function buildVariantsOf(form: BuildingForm): BuildingModel[] {
  return VARIANT_BUILDERS[form].map((buildParts) =>
    buildBuildingModel(buildParts)
  )
}

describe('buildBuildingModel', () => {
  it.each(VARIANTS)(
    'builds variant $index of a $form with a body to tint and finished neutral parts',
    ({buildParts}) => {
      const model = buildBuildingModel(buildParts)

      expect(model.get('body')?.getAttribute('position').count).toBeGreaterThan(
        0
      )
      expect([...model.keys()].length).toBeGreaterThan(1)
    }
  )

  it.each(VARIANTS)(
    'keeps every part of variant $index of a $form',
    ({buildParts}) => {
      const parts = buildParts()

      expect(countModelVertices(buildBuildingModel(buildParts))).toBe(
        parts.reduce(
          (sum, [, geometry]) =>
            sum + (geometry.index ?? geometry.getAttribute('position')).count,
          0
        )
      )
    }
  )

  it.each(VARIANTS)(
    'keeps the height of variant $index of a $form',
    ({buildParts}) => {
      expect(measureModel(buildBuildingModel(buildParts)).max.y).toBeCloseTo(
        measureParts(buildParts()).max.y
      )
    }
  )

  it('shrinks only a footprint that needs room to turn', () => {
    const measureShrinkage = (form: BuildingForm) =>
      VARIANT_BUILDERS[form].map(
        (buildParts) =>
          measureModel(buildBuildingModel(buildParts)).max.x /
          measureParts(buildParts()).max.x
      )

    for (const share of measureShrinkage('hut')) expect(share).toBeCloseTo(1)
    for (const share of measureShrinkage('tower-complex')) {
      expect(share).toBeLessThan(0.95)
    }
  })

  it('serves every variant of every form a model of its own', () => {
    const shapes = VARIANTS.map(({buildParts}) => {
      const model = buildBuildingModel(buildParts)
      return JSON.stringify(
        [...model].map(([slot, geometry]) => [
          slot,
          [...geometry.getAttribute('position').array].map((coordinate) =>
            coordinate.toFixed(2)
          )
        ])
      )
    })

    expect(new Set(shapes).size).toBe(VARIANTS.length)
  })

  it.each<BuildingForm[]>([
    ['hut', 'house', 'mansion'],
    ['supermarket', 'skyscraper', 'tower-complex']
  ])(
    'builds every variant of a stage grander than those of the one before: %s, %s, %s',
    (...line) => {
      const [first = [], second = [], third = []] = line.map((form) =>
        buildVariantsOf(form).map(measureVolume)
      )

      expect(Math.min(...second)).toBeGreaterThan(Math.max(...first))
      expect(Math.min(...third)).toBeGreaterThan(Math.max(...second))
    }
  )

  it('builds the tall forms taller as they grow', () => {
    const [skyscraperHeights = [], towerComplexHeights = []] = (
      ['skyscraper', 'tower-complex'] as const
    ).map((form) =>
      buildVariantsOf(form).map((model) => measureModel(model).max.y)
    )

    expect(Math.min(...towerComplexHeights)).toBeGreaterThan(
      Math.max(...skyscraperHeights)
    )
  })
})
