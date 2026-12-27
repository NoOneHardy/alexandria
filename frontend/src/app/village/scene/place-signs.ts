import type {Building} from '@alexandria/common/building-schema'
import {
  Box3,
  MathUtils,
  type PerspectiveCamera,
  type Vector2,
  Vector3
} from 'three'
import type {CanvasBox} from '../models/canvas-box'
import type {Sign} from '../models/sign'
import type {SignPlace} from '../models/sign-place'
import type {ViewFrame} from '../models/view-frame'
import {convertToCanvas} from './convert-to-canvas'
import {HALF_PLOT} from './half-plot'
import {UNKNOWN_BUILDING_SIZE} from './unknown-building-size'

const SMALL_SIGN_PX = 24
// Tried in this order, between a sign and the edge of what it names.
const GAPS_PX = [16, 4, 34]
const EDGE_MARGIN_PX = 2
// How far towards a corner a sign stands, compared with one at a side.
const CORNER_REACH = 0.75

type Size = Pick<CanvasBox, 'width' | 'height'>

interface Surroundings {
  boxes: ReadonlyMap<Building, Box3>
  pins: readonly CanvasBox[]
  /** What else lies on the canvas, such as its controls. */
  covers: readonly CanvasBox[]
  camera: PerspectiveCamera
  viewport: ViewFrame['viewport']
}

/**
 * Where each sign stands, in the order given, so that it covers no Building, no
 * pin and no other sign. Undefined for one without room.
 */
export function placeSigns(
  signs: readonly {sign: Sign; nameSize: Size}[],
  {boxes, pins, covers, camera, viewport}: Surroundings
): (SignPlace | undefined)[] {
  camera.updateMatrixWorld()
  const buildingsByHome = signs.map(({sign: {buildings}}) =>
    buildings.flatMap(
      (building) =>
        surroundOnCanvas(
          boxes.get(building) ?? buildUnknownBox(building),
          camera,
          viewport
        ) ?? []
    )
  )
  const taken = [...buildingsByHome.flat(), ...pins, ...covers]
  return signs.map(({sign, nameSize}, index) => {
    const own = buildingsByHome[index] ?? []
    const others = buildingsByHome.filter((home) => home !== own).flat()
    const place = listPlaces(sign, nameSize, camera, viewport).find(
      (candidate) =>
        isWithin(candidate, viewport) &&
        !taken.some((box) => overlap(candidate, box)) &&
        measureDistanceToNearest(candidate, own) <
          measureDistanceToNearest(candidate, others)
    )
    if (place !== undefined) taken.push(place)
    return place
  })
}

function listPlaces(
  sign: Sign,
  nameSize: Size,
  camera: PerspectiveCamera,
  viewport: ViewFrame['viewport']
): SignPlace[] {
  const middle = new Vector3(sign.middle.x, 0, sign.middle.z)
  const middleAt = locateOnCanvas(middle, camera, viewport)
  if (middleAt === undefined) return []
  const sides = listSides(sign, camera).flatMap((side) => {
    const distance =
      Math.abs(side.x) * sign.halfWidth +
      Math.abs(side.z) * sign.halfDepth +
      HALF_PLOT
    const edge = locateOnCanvas(
      middle.clone().addScaledVector(side, distance),
      camera,
      viewport
    )
    if (edge === undefined) return []
    return {edge, outwards: edge.clone().sub(middleAt).normalize()}
  })
  return [
    {...nameSize, isSmall: false},
    {width: SMALL_SIGN_PX, height: SMALL_SIGN_PX, isSmall: true}
  ].flatMap((size) =>
    GAPS_PX.flatMap((gap) =>
      sides.map(({edge, outwards}) => ({
        ...size,
        left:
          edge.x +
          outwards.x * (gap + (size.width / 2) * Math.abs(outwards.x)) -
          size.width / 2,
        top: edge.y + outwards.y * (gap + size.height / 2) - size.height / 2
      }))
    )
  )
}

// Directions along the ground, the most wanted first. The Brickyard lies at the
// back of the Village, so its sign starts there.
function listSides({problemId}: Sign, camera: PerspectiveCamera): Vector3[] {
  const view = camera.getWorldDirection(new Vector3())
  const front = new Vector3(-view.x, 0, -view.z).normalize()
  const beside = new Vector3(-front.z, 0, front.x)
  const sides =
    problemId === null
      ? [
          new Vector3(0, 0, -1),
          new Vector3(1, 0, 0),
          new Vector3(-1, 0, 0),
          new Vector3(0, 0, 1)
        ]
      : [front, beside, beside.clone().negate(), front.clone().negate()]
  const corners = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1]
  ].map(([across = 0, forwards = 0]) =>
    beside
      .clone()
      .multiplyScalar(across)
      .addScaledVector(front, forwards)
      .multiplyScalar(CORNER_REACH)
  )
  return [...sides, ...corners]
}

function locateOnCanvas(
  point: Vector3,
  camera: PerspectiveCamera,
  viewport: ViewFrame['viewport']
): Vector2 | undefined {
  const onScreen = point.clone().project(camera)
  return onScreen.z > 1 ? undefined : convertToCanvas(onScreen, viewport)
}

function buildUnknownBox({position: {x, z}}: Building): Box3 {
  const {height, halfWidth} = UNKNOWN_BUILDING_SIZE
  return new Box3(
    new Vector3(x - halfWidth, 0, z - halfWidth),
    new Vector3(x + halfWidth, height, z + halfWidth)
  )
}

// Undefined for a box behind the camera. Zoomed in on a tall Building, the
// camera sees only the part of its box that lies in front of it.
function surroundOnCanvas(
  box: Box3,
  camera: PerspectiveCamera,
  viewport: ViewFrame['viewport']
): CanvasBox | undefined {
  const onCanvas = listCornersInFront(box, camera).map((corner) =>
    convertToCanvas(corner.applyMatrix4(camera.projectionMatrix), viewport)
  )
  if (onCanvas.length === 0) return undefined
  const left = Math.min(...onCanvas.map(({x}) => x))
  const top = Math.min(...onCanvas.map(({y}) => y))
  return {
    left,
    top,
    width: Math.max(...onCanvas.map(({x}) => x)) - left,
    height: Math.max(...onCanvas.map(({y}) => y)) - top
  }
}

// As the camera sees them, with new corners where its near plane cuts the box.
function listCornersInFront(
  {min, max}: Box3,
  camera: PerspectiveCamera
): Vector3[] {
  const nearest = -camera.near
  const corners = [min.x, max.x].flatMap((x) =>
    [min.y, max.y].flatMap((y) =>
      [min.z, max.z].map((z) =>
        new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse)
      )
    )
  )
  const inFront = corners.filter(({z}) => z <= nearest)
  const behind = corners.filter(({z}) => z > nearest)
  const cuts = inFront.flatMap((seen) =>
    behind.map((hidden) =>
      seen.clone().lerp(hidden, (nearest - seen.z) / (hidden.z - seen.z))
    )
  )
  return [...inFront, ...cuts]
}

function isWithin(
  {left, top, width, height}: CanvasBox,
  viewport: ViewFrame['viewport']
): boolean {
  return (
    left >= EDGE_MARGIN_PX &&
    left + width <= viewport.width - EDGE_MARGIN_PX &&
    top >= 0 &&
    top + height <= viewport.height
  )
}

function overlap(one: CanvasBox, other: CanvasBox): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  )
}

function measureDistanceToNearest(
  sign: CanvasBox,
  boxes: readonly CanvasBox[]
): number {
  const x = sign.left + sign.width / 2
  const y = sign.top + sign.height / 2
  return Math.min(
    ...boxes.map(({left, top, width, height}) =>
      Math.hypot(
        x - MathUtils.clamp(x, left, left + width),
        y - MathUtils.clamp(y, top, top + height)
      )
    )
  )
}
