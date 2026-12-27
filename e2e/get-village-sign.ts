import type {Locator, Page} from '@playwright/test'

/** The sign of a Neighbourhood or the Brickyard, also while it is small. */
export function getVillageSign(page: Page, title: string): Locator {
  return page
    .locator('alx-village-signs .sign')
    .filter({has: page.locator('.name').getByText(title, {exact: true})})
}
