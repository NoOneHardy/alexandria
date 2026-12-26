import type {Locator, Page} from '@playwright/test'

/** The card on the start page while it leads with this Idea, or these of a Merge. */
export function getNeedsYouCard(page: Page, title: string): Locator {
  return page.getByRole('region', {name: title, exact: true})
}
