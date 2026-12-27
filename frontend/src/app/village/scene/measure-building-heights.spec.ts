import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestModelFile} from '../testing/build-test-model-file'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {placeTestModels} from '../testing/place-test-models'
import {measureBuildingHeights} from './measure-building-heights'

const BRICK = buildTestBuilding('brick', 'brick', 0, 0)
const SKYSCRAPER = buildTestBuilding('skyscraper', 'skyscraper', 3, 0)

describe('measureBuildingHeights', () => {
  it('measures each Building up to its highest part', () => {
    const heights = measureBuildingHeights(
      placeTestBuildings([BRICK, SKYSCRAPER])
    )

    expect(heights.get(BRICK)).toBeGreaterThan(0)
    expect(heights.get(BRICK)).toBeLessThan(1)
    expect(heights.get(SKYSCRAPER)).toBeGreaterThan(3)
  })

  it('measures the model of a Custom Building Set as it stands, enlarged to its Plot', async () => {
    const custom = {...BRICK, modelHash: 'kettle-model'}
    const buildings = await placeTestModels([custom], () =>
      Promise.resolve(buildTestModelFile([1, 3, 1]))
    )

    const heights = measureBuildingHeights(buildings.getPlacedBuildings())

    expect(heights.get(custom)).toBeCloseTo(7.2)
  })
})
