import type {Building} from '@alexandria/common/building-schema'
import {PerspectiveCamera, Raycaster, Vector2, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import type {CanvasBox} from '../models/canvas-box'
import type {SignPlace} from '../models/sign-place'
import {buildTestBuilding} from '../testing/build-test-building'
import {buildTestPlan} from '../testing/build-test-plan'
import {lookDownOnVillage} from '../testing/look-down-on-village'
import {placeTestBuildings} from '../testing/place-test-buildings'
import {convertToCanvas} from './convert-to-canvas'
import {listBuildingHeights} from './list-building-heights'
import {listSigns} from './list-signs'
import {measureBuildingBoxes} from './measure-building-boxes'
import {placePins} from './place-pins'
import {placeSigns} from './place-signs'

const DESKTOP = {width: 1200, height: 600}
const NAME_SIZE = {width: 120, height: 26}
const FORMS = [
  'brick',
  'house',
  'mansion',
  'skyscraper',
  'tower-complex'
] as const

function buildStreet(
  problemId: string | null,
  positions: [x: number, z: number][],
  form: Building['form'] = 'house'
): Building[] {
  return positions.map(([x, z]) => ({
    ...buildTestBuilding(
      `${problemId ?? 'yard'} ${String(x)} ${String(z)}`,
      form,
      x,
      z
    ),
    homeProblemId: problemId
  }))
}

interface Surroundings {
  covers?: CanvasBox[]
  pinned?: Building[]
  nameSize?: typeof NAME_SIZE
  viewport?: {width: number; height: number}
  camera?: PerspectiveCamera
}

function placeSignsOf(
  buildings: Building[],
  {
    covers = [],
    pinned = [],
    nameSize = NAME_SIZE,
    viewport = DESKTOP,
    camera = lookDownOnVillage()
  }: Surroundings = {}
) {
  const problemIds = new Set(
    buildings.flatMap(({homeProblemId}) => homeProblemId ?? [])
  )
  const signs = listSigns(
    buildTestPlan({
      buildings,
      neighbourhoods: [...problemIds].map((problemId) => ({
        problemId,
        title: problemId,
        position: {x: 0, z: 0}
      }))
    })
  )
  const placed = placeTestBuildings(buildings)
  const boxes = measureBuildingBoxes(placed)
  const heights = listBuildingHeights(boxes)
  const pins = placePins(pinned, heights, camera, viewport)
  const places = placeSigns(
    signs.map((sign) => ({sign, nameSize})),
    {boxes, pins, covers, camera, viewport}
  )
  const buildingsOnCanvas = [...boxes.values()].map(({min, max}) =>
    surround(
      [min.x, max.x].flatMap((x) =>
        [min.y, max.y].flatMap((y) =>
          [min.z, max.z].map((z) =>
            convertToCanvas(new Vector3(x, y, z).project(camera), viewport)
          )
        )
      )
    )
  )
  return {
    byProblem: new Map(
      signs.map(({problemId}, index) => [problemId, places[index]])
    ),
    shown: places.filter((place) => place !== undefined),
    pins,
    buildingsOnCanvas,
    meshes: placed.instances.map(({mesh}) => mesh)
  }
}

function surround(points: {x: number; y: number}[]): CanvasBox {
  const left = Math.min(...points.map(({x}) => x))
  const top = Math.min(...points.map(({y}) => y))
  return {
    left,
    top,
    width: Math.max(...points.map(({x}) => x)) - left,
    height: Math.max(...points.map(({y}) => y)) - top
  }
}

function overlap(one: CanvasBox, other: CanvasBox): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  )
}

function getShown(place: SignPlace | undefined): SignPlace {
  if (place === undefined) throw new Error('The sign is hidden')
  return place
}

// The same numbers on every run.
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

const STREET = buildStreet('plants', [
  [-3, 0],
  [0, 0],
  [3, 0]
])

describe('placeSigns', () => {
  it('stands a sign in front of its Neighbourhood, as wide as its name', () => {
    const {shown, buildingsOnCanvas} = placeSignsOf(STREET)

    const sign = getShown(shown[0])
    expect(sign).toMatchObject({...NAME_SIZE, isSmall: false})
    expect(sign.left + sign.width / 2).toBeCloseTo(600)
    for (const {top, height} of buildingsOnCanvas) {
      expect(sign.top).toBeGreaterThan(top + height)
    }
  })

  it('stands the sign of the Brickyard behind it', () => {
    const {shown, buildingsOnCanvas} = placeSignsOf(
      buildStreet(null, [[0, 0]], 'brick')
    )

    const sign = getShown(shown[0])
    expect(sign.top + sign.height).toBeLessThan(buildingsOnCanvas[0]?.top ?? 0)
  })

  it('moves a sign to another side when a control is in the way', () => {
    const free = getShown(placeSignsOf(STREET).shown[0])

    const moved = getShown(placeSignsOf(STREET, {covers: [free]}).shown[0])

    expect(overlap(moved, free)).toBe(false)
    expect(moved.isSmall).toBe(false)
  })

  it('moves a sign to another side when a Building or its pin is in the way', () => {
    const free = getShown(placeSignsOf(STREET).shown[0])
    const inFront = buildStreet('noise', [[0, 7]], 'skyscraper')

    const {byProblem, buildingsOnCanvas, pins} = placeSignsOf(
      [...STREET, ...inFront],
      {pinned: inFront}
    )

    const moved = getShown(byProblem.get('plants'))
    expect(moved).not.toMatchObject({left: free.left, top: free.top})
    for (const inTheWay of [...buildingsOnCanvas, ...pins]) {
      expect(overlap(moved, inTheWay)).toBe(false)
    }
  })

  it('moves a sign to another side when only a pin is in the way', () => {
    const hut = buildStreet(null, [[0, 0]], 'hut')
    const free = getShown(placeSignsOf(hut).shown[0])

    const {shown, pins} = placeSignsOf(hut, {pinned: hut})

    const [pin] = pins
    if (pin === undefined) throw new Error('The Building has no pin')
    expect(overlap(free, pin)).toBe(true)
    expect(overlap(getShown(shown[0]), pin)).toBe(false)
  })

  it('moves a sign closer to its Buildings, or further away, before it shrinks', () => {
    const free = getShown(placeSignsOf(STREET).shown[0])
    const bottom = free.top + free.height
    const everywhereElse = [
      {left: 0, top: 0, width: DESKTOP.width, height: DESKTOP.height / 2},
      {left: 0, top: 0, width: free.left - 1, height: DESKTOP.height},
      {
        left: free.left + free.width + 1,
        top: 0,
        width: DESKTOP.width,
        height: DESKTOP.height
      }
    ]

    const closer = placeSignsOf(STREET, {
      covers: [
        ...everywhereElse,
        {left: 0, top: bottom - 5, width: DESKTOP.width, height: 200}
      ]
    }).shown[0]
    const further = placeSignsOf(STREET, {
      covers: [
        ...everywhereElse,
        {left: 0, top: free.top, width: DESKTOP.width, height: 10}
      ]
    }).shown[0]

    expect(getShown(closer)).toMatchObject({isSmall: false})
    expect(closer?.top).toBeCloseTo(free.top - 12)
    expect(getShown(further)).toMatchObject({isSmall: false})
    expect(further?.top).toBeCloseTo(free.top + 18)
  })

  it('stands a sign beside the last Building of a street, and at a corner once every side is taken', () => {
    const {shown, buildingsOnCanvas} = placeSignsOf(STREET)
    const free = getShown(shown[0])
    const frontAndBack = {...free, top: 0, height: DESKTOP.height}
    const row = surround(
      buildingsOnCanvas.flatMap(({left, top, width, height}) => [
        {x: left, y: top},
        {x: left + width, y: top + height}
      ])
    )

    const beside = getShown(
      placeSignsOf(STREET, {covers: [frontAndBack]}).shown[0]
    )
    const atCorner = getShown(
      placeSignsOf(STREET, {
        nameSize: {width: 60, height: 26},
        covers: [
          {...frontAndBack, left: 590, width: 20},
          {...row, left: 0, width: DESKTOP.width}
        ]
      }).shown[0]
    )

    expect(beside.isSmall).toBe(false)
    expect(beside.left + beside.width).toBeLessThan(row.left)
    expect(beside.top).toBeLessThan(row.top + row.height)
    expect(atCorner.isSmall).toBe(false)
    expect(atCorner.top).toBeGreaterThan(row.top + row.height)
    expect(atCorner.left + atCorner.width).toBeLessThan(590)
  })

  it('leaves a place that is free but nearer to another Neighbourhood', () => {
    const free = getShown(placeSignsOf(STREET).shown[0])
    const inFront = buildStreet('noise', [[0, 6.5]], 'brick')

    const {byProblem, buildingsOnCanvas} = placeSignsOf([...STREET, ...inFront])

    expect(buildingsOnCanvas.some((box) => overlap(free, box))).toBe(false)
    expect(byProblem.get('plants')).not.toMatchObject({top: free.top})
  })

  it('lies on no Building either when the map is zoomed in on tall ones', () => {
    const random = createRandom(8)
    let shownCount = 0
    for (let view = 0; view < 12; view++) {
      const buildings = [-15, -9, -3, 3, 9, 15].flatMap((z) =>
        buildStreet(
          `street ${String(z)}`,
          [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((x) => [x, z]),
          random() < 0.5 ? 'skyscraper' : 'tower-complex'
        ).filter(() => random() < 0.5)
      )
      const camera = new PerspectiveCamera(32, 2, 0.1, 900)
      const target = new Vector3(random() * 14 - 7, 0, random() * 24 - 12)
      // As close as the map lets a person zoom in.
      camera.position
        .copy(target)
        .addScaledVector(new Vector3(0, 1.25, 1).normalize(), 8)
      camera.lookAt(target)
      camera.updateMatrixWorld()

      const {shown, meshes} = placeSignsOf(buildings, {camera})

      const raycaster = new Raycaster()
      for (const {left, top, width, height} of shown) {
        shownCount++
        for (const x of [left, left + width / 2, left + width]) {
          for (const y of [top, top + height]) {
            raycaster.setFromCamera(
              new Vector2(
                (x / DESKTOP.width) * 2 - 1,
                1 - (y / DESKTOP.height) * 2
              ),
              camera
            )
            expect(raycaster.intersectObjects(meshes)).toHaveLength(0)
          }
        }
      }
    }
    expect(shownCount).toBeGreaterThan(0)
  })

  it('keeps clear of a Building whose model is still loading', () => {
    const free = getShown(placeSignsOf(STREET).shown[0])
    const inFront = buildStreet('noise', [[0, 3.5]]).map((building) => ({
      ...building,
      modelHash: 'kettle-model'
    }))

    const {byProblem} = placeSignsOf([...STREET, ...inFront])

    expect(byProblem.get('plants')).not.toMatchObject({top: free.top})
  })

  it('shrinks a sign whose name has no room on any side', () => {
    const sign = getShown(
      placeSignsOf(STREET, {nameSize: {width: DESKTOP.width, height: 26}})
        .shown[0]
    )

    expect(sign).toMatchObject({width: 24, height: 24, isSmall: true})
  })

  it('hides a sign without room for even a small one', () => {
    const everything = {left: 0, top: 0, ...DESKTOP}

    expect(placeSignsOf(STREET, {covers: [everything]}).shown).toEqual([])
  })

  it('hides the sign of a Neighbourhood behind the camera or out of sight', () => {
    expect(placeSignsOf(buildStreet('behind', [[0, 200]])).shown).toEqual([])
    expect(placeSignsOf(buildStreet('beside', [[90, 0]])).shown).toEqual([])
  })

  it('never lies on a Building, a pin, a control or another sign, nor past the edge, in any Village', () => {
    const random = createRandom(519)
    const shownCounts = {name: 0, small: 0, hidden: 0}
    for (let village = 0; village < 14; village++) {
      const viewport = village % 2 === 0 ? DESKTOP : {width: 390, height: 700}
      const camera = lookDownOnVillage()
      camera.aspect = viewport.width / viewport.height
      camera.position.multiplyScalar(0.5 + random())
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const buildings = Array.from({length: 6}, (_, home) => {
        const x = Math.round(random() * 14 - 7) * 3
        const z = Math.round(random() * 10 - 5) * 3
        return Array.from({length: 3}, (_place, place) =>
          buildStreet(
            home === 0 ? null : `problem ${String(home)}`,
            [[x + place * 3, z]],
            FORMS[Math.floor(random() * FORMS.length)]
          )
        ).flat()
      }).flat()
      const controls = {
        left: viewport.width - 70,
        top: 10,
        width: 60,
        height: 130
      }

      const {shown, pins, buildingsOnCanvas} = placeSignsOf(buildings, {
        viewport,
        camera,
        covers: [controls],
        pinned: buildings.filter(() => random() < 0.3)
      })

      shown.forEach((sign, index) => {
        const inTheWay = [
          ...buildingsOnCanvas,
          ...pins,
          controls,
          ...shown.slice(0, index)
        ]
        expect(inTheWay.filter((box) => overlap(sign, box))).toEqual([])
        expect(sign.left).toBeGreaterThanOrEqual(0)
        expect(sign.top).toBeGreaterThanOrEqual(0)
        expect(sign.left + sign.width).toBeLessThanOrEqual(viewport.width)
        expect(sign.top + sign.height).toBeLessThanOrEqual(viewport.height)
        shownCounts[sign.isSmall ? 'small' : 'name']++
      })
      shownCounts.hidden += 6 - shown.length
    }
    expect(Math.min(...Object.values(shownCounts))).toBeGreaterThan(0)
  })

  it('stands nearer to its own Buildings than to any other', () => {
    const neighbours = [
      ...buildStreet('plants', [[0, 0]]),
      ...buildStreet('noise', [[0, 6]]),
      ...buildStreet('focus', [[6, 0]])
    ]

    const {byProblem, buildingsOnCanvas} = placeSignsOf(neighbours)

    const {left, top, width, height} = getShown(byProblem.get('plants'))
    const distances = buildingsOnCanvas.map((box) =>
      Math.hypot(
        Math.max(
          box.left - left - width / 2,
          0,
          left + width / 2 - box.left - box.width
        ),
        Math.max(
          box.top - top - height / 2,
          0,
          top + height / 2 - box.top - box.height
        )
      )
    )
    expect(distances[0]).toBe(Math.min(...distances))
  })
})
