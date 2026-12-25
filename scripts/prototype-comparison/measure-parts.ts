import type {Page} from '@playwright/test'
import type {ComparedPart} from './compared-part.ts'
import {measureElement} from './measure-element.ts'
import type {MeasuredElement} from './measured-element.ts'

// A wrong name would leave the space unmeasured, as if it were the same.
const rejectUnknownNeighbours = (parts: readonly ComparedPart[]): void => {
  const names = new Set(['window', ...parts.map(({name}) => name)])
  for (const {name, below, alongside, after} of parts) {
    for (const neighbour of [below, alongside, after]) {
      if (neighbour !== undefined && !names.has(neighbour)) {
        throw new Error(
          `"${name}" is measured from "${neighbour}", which is no part of its screen.`
        )
      }
    }
  }
}

/** Measures the parts of the side the page shows; one it doesn't show is left out. */
export async function measureParts(
  page: Page,
  side: 'app' | 'prototype',
  parts: readonly ComparedPart[]
): Promise<Map<string, MeasuredElement>> {
  rejectUnknownNeighbours(parts)
  const measured = new Map<string, MeasuredElement>()
  for (const part of parts) {
    const finder = part[side]
    const found =
      typeof finder === 'string' ? page.locator(finder) : finder(page)
    const shown = found.filter({visible: true}).first()
    if ((await shown.count()) === 0) continue
    measured.set(part.name, await shown.evaluate(measureElement))
  }
  for (const {name, below, alongside, after} of parts) {
    const element = measured.get(name)
    if (element === undefined) continue
    if (after === undefined) {
      element.values['distance from the left'] = element.left
    } else {
      const previous = measured.get(after)
      if (previous !== undefined) {
        element.values['space before'] = element.left - previous.right
      }
    }
    if (below === 'window') element.values['space above'] = element.top
    else if (below !== undefined) {
      const previous = measured.get(below)
      if (previous !== undefined) {
        element.values['space above'] = element.top - previous.bottom
      }
    }
    if (alongside !== undefined) {
      const beside = measured.get(alongside)
      if (beside !== undefined) {
        element.values['distance from the top of the part beside it'] =
          element.top - beside.top
      }
    }
  }
  return measured
}
