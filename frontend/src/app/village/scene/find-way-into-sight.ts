import {type PerspectiveCamera, Raycaster, Vector2, Vector3} from 'three'
import type {StandingBuilding} from '../models/standing-building'
import type {ViewFrame} from '../models/view-frame'
import {convertToCanvas} from './convert-to-canvas'

// How far the middle of a Building stays from what lies beside it, and its foot
// and its top from what lies above and below it.
const SPACE_BESIDE_PX = 50
const SPACE_ABOVE_AND_BELOW_PX = 24

/**
 * How far to move the camera along the ground, so that a Building stands clear
 * of the padding. Undefined when it already does.
 */
export function findWayIntoSight(
  {foot, top}: StandingBuilding,
  camera: PerspectiveCamera,
  {viewport, padding}: ViewFrame
): Vector3 | undefined {
  camera.updateMatrixWorld()
  const footAt = convertToCanvas(foot.clone().project(camera), viewport)
  const topAt = convertToCanvas(top.clone().project(camera), viewport)
  const across =
    Math.min(0, viewport.width - padding.right - SPACE_BESIDE_PX - footAt.x) +
    Math.max(0, padding.left + SPACE_BESIDE_PX - footAt.x)
  const down =
    Math.min(
      0,
      viewport.height - padding.bottom - SPACE_ABOVE_AND_BELOW_PX - footAt.y
    ) + Math.max(0, padding.top + SPACE_ABOVE_AND_BELOW_PX - topAt.y)
  if (across === 0 && down === 0) return undefined

  const wantedAt = new Vector2(
    ((footAt.x + across) / viewport.width) * 2 - 1,
    1 - ((footAt.y + down) / viewport.height) * 2
  )
  const raycaster = new Raycaster()
  raycaster.setFromCamera(wantedAt, camera)
  const {origin, direction} = raycaster.ray
  const wantedOnGround = raycaster.ray.at(
    (foot.y - origin.y) / direction.y,
    new Vector3()
  )
  return foot.clone().sub(wantedOnGround)
}
