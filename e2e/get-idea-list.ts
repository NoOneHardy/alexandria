import type {Locator, Page} from '@playwright/test'

/**
 * The part of the start page that holds all Ideas. It tells the page apart,
 * whose heading is the Title of the Idea it leads with.
 */
export function getIdeaList(page: Page): Locator {
  return page.getByRole('region', {name: 'All Ideas', exact: true})
}
