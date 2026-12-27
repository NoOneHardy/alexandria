import type {Building} from '@alexandria/common/building-schema'
import type {Vector2} from 'three'
import type {Pin} from '../models/pin'

/** The Building whose pin lies under the point, or at most `reach` beside it. */
export function pickPin(
  {x, y}: Vector2,
  pins: readonly Pin[],
  reach: number
): Building | undefined {
  const hit = pins
    .filter(
      ({left, top, width, height}) =>
        x >= left - reach &&
        x <= left + width + reach &&
        y >= top - reach &&
        y <= top + height + reach
    )
    .map((pin) => ({
      pin,
      distance: Math.hypot(
        pin.left + pin.width / 2 - x,
        pin.top + pin.height / 2 - y
      )
    }))
    .sort((one, other) => one.distance - other.distance)[0]
  return hit?.pin.building
}
