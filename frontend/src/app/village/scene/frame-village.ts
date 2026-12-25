import {type PerspectiveCamera, Vector3} from 'three'
import type {ViewFrame} from '../models/view-frame'

const UP = new Vector3(0, 1, 0)

// Where a camera that looks from `towardsCamera` stands to show every point
// inside the padding, as close as it can. Its target lies on the ground,
// which a drag moves along.
export function frameVillage(
  points: Vector3[],
  towardsCamera: Vector3,
  camera: PerspectiveCamera,
  {viewport, padding}: ViewFrame
): {position: Vector3; target: Vector3} {
  const forward = towardsCamera.clone().normalize().negate()
  const right = forward.clone().cross(UP).normalize()
  const up = right.clone().cross(forward)
  const upSlope = Math.tan((camera.fov * Math.PI) / 360)
  const acrossSlope = (upSlope * viewport.width) / viewport.height

  const across = fitAxis(
    points.map((point) => [point.dot(right), point.dot(forward)]),
    acrossSlope * (1 - (2 * padding.left) / viewport.width),
    acrossSlope * (1 - (2 * padding.right) / viewport.width)
  )
  const upwards = fitAxis(
    points.map((point) => [point.dot(up), point.dot(forward)]),
    upSlope * (1 - (2 * padding.bottom) / viewport.height),
    upSlope * (1 - (2 * padding.top) / viewport.height)
  )
  const depth = Math.min(across.depth, upwards.depth)
  const position = new Vector3()
    .addScaledVector(right, across.centreAt(depth))
    .addScaledVector(up, upwards.centreAt(depth))
    .addScaledVector(forward, depth)
  const target = position
    .clone()
    .addScaledVector(forward, -position.y / forward.y)
  return {position, target}
}

// A point at `offset` and `depth` is in view from a camera at `c` and `d` when
// -(depth - d) * lowSlope <= offset - c <= (depth - d) * highSlope.
function fitAxis(
  points: (readonly [offset: number, depth: number])[],
  lowSlope: number,
  highSlope: number
): {depth: number; centreAt: (depth: number) => number} {
  const low = Math.min(
    ...points.map(([offset, depth]) => offset + depth * lowSlope)
  )
  const high = Math.max(
    ...points.map(([offset, depth]) => offset - depth * highSlope)
  )
  return {
    depth: (low - high) / (lowSlope + highSlope),
    centreAt: (depth) => (high + depth * highSlope + low - depth * lowSlope) / 2
  }
}
