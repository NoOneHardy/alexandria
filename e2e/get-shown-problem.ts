import type {Locator, Page} from '@playwright/test'

/** The opened Problem: beside the list on the desktop, the whole page on the phone. */
export function getShownProblem(page: Page, title: string): Locator {
  return page.getByRole('region', {name: `Problem: ${title}`, exact: true})
}
