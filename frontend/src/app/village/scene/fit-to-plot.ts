import {
  Box3,
  BoxGeometry,
  Group,
  Line,
  Mesh,
  type Object3D,
  Points,
  Vector3
} from 'three'
import {SET_MODEL_HALF_WIDTH} from './set-model-half-width'
import {SET_MODEL_MAX_HEIGHT} from './set-model-max-height'

export function fitToPlot(model: Object3D): Group {
  const bounds = new Box3().setFromObject(model, true)
  const size = bounds.getSize(new Vector3())
  const scale = Math.min(
    (2 * SET_MODEL_HALF_WIDTH) / Math.max(size.x, size.z),
    SET_MODEL_MAX_HEIGHT / size.y
  )
  // Also true for a model with nothing to see, or with vertices that are no
  // numbers.
  if (bounds.isEmpty() || !Number.isFinite(scale) || scale <= 0) {
    throw new Error('The model has no size to fit to its Plot')
  }
  const middle = bounds.getCenter(new Vector3())
  const fitted = new Group()
  fitted.scale.setScalar(scale)
  fitted.position.set(middle.x, bounds.min.y, middle.z).multiplyScalar(-scale)
  fitted.add(model)
  const standing = new Group().add(fitted)
  if (hasLinesOrPoints(model)) {
    standing.add(buildPickTarget(size.multiplyScalar(scale)))
  }
  return standing
}

function hasLinesOrPoints(model: Object3D): boolean {
  let isFound = false
  model.traverse((part) => {
    isFound ||= part instanceof Line || part instanceof Points
  })
  return isFound
}

// Lines and points have no surface to hit, so `pickBuilding` leaves them out
// and hits this unseen box around them.
function buildPickTarget({x, y, z}: Vector3): Mesh {
  const target = new Mesh(new BoxGeometry(x, y, z).translate(0, y / 2, 0))
  target.visible = false
  return target
}
