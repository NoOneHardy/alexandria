import {buildingFormSchema} from '@alexandria/common/building-form-schema'
import {PerspectiveCamera, Raycaster, type Vector2, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestModelFile} from '../testing/build-test-model-file'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {placeTestModels} from '../testing/place-test-models'
import {locateBuildingOnScreen} from './locate-building-on-screen'
import {pickBuilding} from './pick-building'

const KETTLE = buildTestBuilding('kettle', 'house', 0, 0)
const TEAPOT = buildTestBuilding('teapot', 'skyscraper', 0, -6)
const BRICK = buildTestBuilding('brick', 'brick', 0, -6)

function lookFrom(x: number, y: number, z: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(45, 1, 0.1, 500)
  camera.position.set(x, y, z)
  camera.lookAt(0, 0, -3)
  camera.updateMatrixWorld()
  return camera
}

function pickAt(
  onScreen: Vector2,
  camera: PerspectiveCamera,
  placed: ReturnType<typeof placeTestBuildings>
) {
  const raycaster = new Raycaster()
  raycaster.setFromCamera(onScreen, camera)
  return pickBuilding(raycaster, placed)
}

describe('locateBuildingOnScreen', () => {
  it('finds a point on screen where each Building can be picked', () => {
    const placed = placeTestBuildings([KETTLE, TEAPOT])
    const camera = lookFrom(0, 12, 20)

    for (const building of [KETTLE, TEAPOT]) {
      const onScreen = locateBuildingOnScreen(building, camera, placed)

      expect(onScreen && pickAt(onScreen, camera, placed)).toBe(building)
    }
  })

  it.each(buildingFormSchema.options)(
    'finds a point where every variant of a %s can be picked',
    (form) => {
      const variants = [0, 1, 2].map((variationSeed) =>
        buildTestBuilding(
          `${form} ${String(variationSeed)}`,
          form,
          (variationSeed - 1) * 3,
          0,
          variationSeed
        )
      )
      const placed = placeTestBuildings(variants)
      const camera = lookFrom(0, 12, 20)

      for (const building of variants) {
        const onScreen = locateBuildingOnScreen(building, camera, placed)

        expect(onScreen && pickAt(onScreen, camera, placed)).toBe(building)
      }
    }
  )

  it('finds a point where the model of a Custom Building Set can be picked', async () => {
    const custom = {...KETTLE, modelHash: 'kettle-model'}
    const buildings = await placeTestModels([custom, TEAPOT], () =>
      Promise.resolve(buildTestModelFile([1, 3, 1]))
    )
    const camera = lookFrom(0, 12, 20)
    const raycaster = new Raycaster()

    const onScreen = locateBuildingOnScreen(
      custom,
      camera,
      buildings.getPlacedBuildings()
    )

    if (onScreen === undefined) throw new Error('The model is not on screen')
    raycaster.setFromCamera(onScreen, camera)
    expect(pickBuilding(raycaster, buildings.getPlacedBuildings())).toBe(custom)
  })

  it('finds a tall Building above the one in front of it', () => {
    const placed = placeTestBuildings([KETTLE, TEAPOT])
    const camera = lookFrom(0, 1, 20)

    const onScreen = locateBuildingOnScreen(TEAPOT, camera, placed)

    expect(onScreen && pickAt(onScreen, camera, placed)).toBe(TEAPOT)
  })

  it('finds the tall model of a Custom Building Set above the one in front of it', async () => {
    const custom = {...TEAPOT, modelHash: 'teapot-model'}
    const buildings = await placeTestModels([KETTLE, custom], () =>
      Promise.resolve(buildTestModelFile([1, 4, 1]))
    )

    const onScreen = locateBuildingOnScreen(
      custom,
      lookFrom(0, 1, 20),
      buildings.getPlacedBuildings()
    )

    expect(onScreen).toBeDefined()
  })

  it('finds a point below what covers the top of a Building', () => {
    const placed = placeTestBuildings([TEAPOT])
    const camera = lookFrom(0, 12, 20)
    const uncovered = locateBuildingOnScreen(TEAPOT, camera, placed)
    const coveredFrom = uncovered?.y ?? 0

    const onScreen = locateBuildingOnScreen(
      TEAPOT,
      camera,
      placed,
      ({y}) => y >= coveredFrom
    )

    expect(onScreen?.y).toBeLessThan(coveredFrom)
    expect(onScreen && pickAt(onScreen, camera, placed)).toBe(TEAPOT)
  })

  it('finds no point for a Building hidden behind another', () => {
    const placed = placeTestBuildings([KETTLE, BRICK])
    const camera = lookFrom(0, 0.5, 20)

    expect(locateBuildingOnScreen(BRICK, camera, placed)).toBeUndefined()
  })

  it('finds no point for a Building behind the camera', () => {
    const placed = placeTestBuildings([KETTLE])
    const camera = lookFrom(0, 12, 20)
    camera.lookAt(new Vector3(0, 12, 40))
    camera.updateMatrixWorld()

    expect(locateBuildingOnScreen(KETTLE, camera, placed)).toBeUndefined()
  })
})
