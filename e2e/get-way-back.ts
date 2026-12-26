import type {Locator, Page} from '@playwright/test'

/** The link above an Idea back to the list, not the one in the header. */
export function getWayBack(page: Page): Locator {
  return page.getByRole('main').getByRole('link', {name: 'Ideas', exact: true})
}
