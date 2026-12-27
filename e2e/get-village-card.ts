import type {Locator, Page} from '@playwright/test'

/** The card that names the Idea of the selected Building. */
export function getVillageCard(page: Page, title: string): Locator {
  return page.getByRole('region', {name: `Idea: ${title}`, exact: true})
}
