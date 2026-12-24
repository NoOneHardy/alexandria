import {
  Box3,
  CatmullRomCurve3,
  IcosahedronGeometry,
  MathUtils,
  Vector3
} from 'three'
import type {ModelPart} from '../models/model-part'
import {buildBlock} from './build-block'
import {HALF_PLOT} from './half-plot'
import {measureTurnedReach} from './measure-turned-reach'

const VINE_COUNT = 14
const VINE_HEIGHT_SHARES = [1, 0.65, 0.85, 0.5]
const LEAF_RADIUS = 0.15
const LEAF_SIZES = [1, 0.7, 0.88]
const LEAF_SPACING = 0.16

// Knows only the bounds of the model, so that it fits any that faces +z on its
// Plot.
export function buildOvergrowth(buildingBounds: Box3): ModelPart[] {
  const bounds = buildingBounds
    .clone()
    .expandByScalar(LEAF_RADIUS)
    .intersect(measureRoomToTurn(buildingBounds.max.y + LEAF_RADIUS))
  return [
    ...Array.from({length: VINE_COUNT}, (_, vineIndex) =>
      buildVine(bounds, vineIndex)
    ).flat(),
    ...buildBarricade(bounds, bounds.max.z - 0.09),
    ...buildBarricade(bounds, bounds.min.z + 0.09)
  ]
}

function measureRoomToTurn(height: number): Box3 {
  const reach = HALF_PLOT / measureTurnedReach(1, 1)
  return new Box3(
    new Vector3(-reach, 0, -reach),
    new Vector3(reach, height, reach)
  )
}

function buildVine(bounds: Box3, vineIndex: number): ModelPart[] {
  const stem = layStem(bounds.clone().expandByScalar(-LEAF_RADIUS), vineIndex)
  const leafCount = Math.ceil(stem.getLength() / LEAF_SPACING)
  return Array.from({length: leafCount}, (_, leafIndex) => {
    const climbed = leafIndex / leafCount
    const {x, y, z} = stem.getPointAt(climbed)
    const radius =
      LEAF_RADIUS *
      (1 - 0.4 * climbed) *
      pickInTurn(LEAF_SIZES, leafIndex + vineIndex)
    // Any turn does, as long as neighbouring leaves differ.
    const turn = leafIndex
    return [
      'foliage',
      new IcosahedronGeometry(radius).rotateY(turn).translate(x, y, z)
    ]
  })
}

// Climbs from the edge of the bounds and leans inwards, because a model may
// have its walls well inside its bounds.
function layStem(bounds: Box3, vineIndex: number): CatmullRomCurve3 {
  const {x: width, y: height, z: depth} = bounds.getSize(new Vector3())
  const middle = bounds.getCenter(new Vector3())
  // A tall model is seldom as wide at its top, such as a crane or an antenna.
  const top =
    Math.min(height, 0.8 + 0.45 * height) *
    pickInTurn(VINE_HEIGHT_SHARES, vineIndex)
  const angle = ((vineIndex + 0.5) / VINE_COUNT) * Math.PI * 2
  const steps = Math.max(4, Math.ceil(top / 0.35))
  return new CatmullRomCurve3(
    Array.from({length: steps + 1}, (_, step) => {
      const climbed = step / steps
      const swayingAngle = angle + Math.sin(step * 0.9 + vineIndex) * 0.14
      const spread = Math.SQRT2 * (1 - 0.25 * climbed)
      const across = MathUtils.clamp(Math.cos(swayingAngle) * spread, -1, 1)
      const along = MathUtils.clamp(Math.sin(swayingAngle) * spread, -1, 1)
      return new Vector3(
        middle.x + (across * width) / 2,
        bounds.min.y + climbed * top,
        middle.z + (along * depth) / 2
      )
    })
  )
}

function buildBarricade(bounds: Box3, z: number): ModelPart[] {
  const size = bounds.getSize(new Vector3())
  const middleX = bounds.getCenter(new Vector3()).x
  const postHeight = Math.min(size.y * 0.6, 1.4)
  const width = size.x * 0.72
  const crossingHeight = postHeight * 0.55
  return [-1, 1].flatMap((side): ModelPart[] => [
    [
      'wood',
      buildBlock(0.12, postHeight, 0.08, middleX + (side * width) / 2, 0, z)
    ],
    [
      'wood',
      buildBlock(Math.hypot(width, crossingHeight), 0.17, 0.05, 0, -0.085)
        .rotateZ(side * Math.atan2(crossingHeight, width))
        .translate(middleX, crossingHeight, z + side * 0.03)
    ]
  ])
}

function pickInTurn(values: number[], index: number): number {
  return values[index % values.length] ?? 1
}
