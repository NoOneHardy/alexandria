import type {ComparedScreen} from './compared-screen.ts'
import type {Difference} from './difference.ts'
import type {Measure} from './measure.ts'
import {MEASURES} from './measures.ts'
import type {MeasuredElement} from './measured-element.ts'
import type {Variant} from './variant.ts'

// Text is laid out in fractions of a pixel, which nobody sees.
const SEEN_FROM_PX = 0.5

const describe = (value: number | string | undefined): string => {
  if (value === undefined) return 'nothing to measure'
  return typeof value === 'number'
    ? `${String(Math.round(value * 10) / 10)}px`
    : value
}

const isSame = (
  prototype: number | string | undefined,
  app: number | string | undefined
): boolean =>
  typeof prototype === 'number' && typeof app === 'number'
    ? Math.abs(prototype - app) < SEEN_FROM_PX
    : prototype === app

export function listDifferences(
  screen: ComparedScreen,
  size: Variant['size'],
  prototype: ReadonlyMap<string, MeasuredElement>,
  app: ReadonlyMap<string, MeasuredElement>
): Difference[] {
  const parts = screen.parts.filter(
    ({onlyOn}) => onlyOn === undefined || onlyOn === size
  )
  return parts.flatMap(({name, below, alongside, after, leaveOut = []}) => {
    const inPrototype = prototype.get(name)
    const inApp = app.get(name)
    if (inPrototype === undefined && inApp === undefined) return []
    if (inPrototype === undefined || inApp === undefined) {
      return [
        {
          screen: screen.name,
          part: name,
          measure: 'shown',
          prototype: inPrototype === undefined ? 'no' : 'yes',
          app: inApp === undefined ? 'no' : 'yes'
        }
      ]
    }
    const neighbours: Partial<Record<Measure, string | undefined>> = {
      'space above': below,
      'distance from the top of the part beside it': alongside,
      'space before': after
    }
    // The neighbour a space is measured from may be missing on one side, which
    // is listed as a difference of its own.
    const isMeasurable = (measure: Measure): boolean => {
      const neighbour = neighbours[measure]
      return (
        neighbour === undefined ||
        neighbour === 'window' ||
        (prototype.has(neighbour) && app.has(neighbour))
      )
    }
    return MEASURES.filter(
      (measure) => !leaveOut.includes(measure) && isMeasurable(measure)
    )
      .filter(
        (measure) => !isSame(inPrototype.values[measure], inApp.values[measure])
      )
      .map((measure) => ({
        screen: screen.name,
        part: name,
        measure,
        prototype: describe(inPrototype.values[measure]),
        app: describe(inApp.values[measure])
      }))
  })
}
