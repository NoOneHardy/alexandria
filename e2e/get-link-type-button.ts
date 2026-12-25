import type {Locator} from '@playwright/test'

/** The button for one kind of Link, whose name goes on with what it means. */
export function getLinkTypeButton(area: Locator, type: string): Locator {
  return area
    .getByRole('button')
    .filter({has: area.page().getByText(type, {exact: true})})
}
