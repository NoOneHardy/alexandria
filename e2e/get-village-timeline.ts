import type {Locator, Page} from '@playwright/test'

export function getVillageTimeline(page: Page): Locator {
  return page.getByRole('region', {name: 'The Village over time', exact: true})
}
