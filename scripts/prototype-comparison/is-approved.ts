import type {Departure} from './departure.ts'
import type {Difference} from './difference.ts'
import type {Variant} from './variant.ts'

const covers = (where: string, {size, mode}: Variant): boolean =>
  where
    .split(',')
    .map((place) => place.trim())
    .some(
      (place) =>
        place === 'everywhere' ||
        place.split(' ').every((word) => word === size || word === mode)
    )

/** Only the same two values are approved, so a further change is listed again. */
export function isApproved(
  difference: Difference,
  variant: Variant,
  departures: readonly Departure[]
): boolean {
  return departures.some(
    ({screen, part, measure, prototype, app, where}) =>
      screen === difference.screen &&
      part === difference.part &&
      measure === difference.measure &&
      prototype === difference.prototype &&
      app === difference.app &&
      covers(where, variant)
  )
}
