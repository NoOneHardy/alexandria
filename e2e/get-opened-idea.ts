import type {Locator, Page} from '@playwright/test'

/** Another Idea that stands open over the capture form. */
export function getOpenedIdea(page: Page, title: string): Locator {
  return page.getByRole('dialog', {name: title, exact: true})
}
