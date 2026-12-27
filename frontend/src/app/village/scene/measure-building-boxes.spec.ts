import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestModelFile} from '../testing/build-test-model-file'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {placeTestModels} from '../testing/place-test-models'
import {measureBuildingBoxes} from './measure-building-boxes'

const BRICK = buildTestBuilding('brick', 'brick', 0, 0)
const SKYSCRAPER = buildTestBuilding('skyscraper', 'skyscraper', 3, 0)
const MANSION = buildTestBuilding('mansion', 'mansion', 30, -6)

describe('measureBuildingBoxes', () => {
  it('measures each Building where it stands, up to its highest part', () => {
    const boxes = measureBuildingBoxes(placeTestBuildings([BRICK, MANSION]))

    const brick = boxes.get(BRICK)
    const mansion = boxes.get(MANSION)
    expect(brick?.max.y).toBeGreaterThan(0)
    expect(brick?.max.y).toBeLessThan(1)
    expect(brick?.max.x).toBeLessThan(1)
    expect(mansion?.min.x).toBeGreaterThan(28)
    expect(mansion?.min.x).toBeLessThan(29.5)
    expect(mansion?.max.x).toBeGreaterThan(30.5)
    expect(mansion?.max.x).toBeLessThan(32)
    expect(mansion?.min.z).toBeLessThan(-6)
    expect(mansion?.max.z).toBeGreaterThan(-6)
  })

  it('measures a tall Building up to its top', () => {
    const boxes = measureBuildingBoxes(placeTestBuildings([SKYSCRAPER]))

    expect(boxes.get(SKYSCRAPER)?.max.y).toBeGreaterThan(3)
  })

  it('measures the model of a Custom Building Set as it stands, enlarged to its Plot', async () => {
    const custom = {...BRICK, modelHash: 'kettle-model'}
    const buildings = await placeTestModels([custom], () =>
      Promise.resolve(buildTestModelFile([1, 3, 1]))
    )

    const boxes = measureBuildingBoxes(buildings.getPlacedBuildings())

    expect(boxes.get(custom)?.max.y).toBeCloseTo(7.2)
  })
})
