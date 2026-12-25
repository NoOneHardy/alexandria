import type {Locator, Page} from '@playwright/test'

/**
 * Opens a part of the shown Idea, such as its Questions, unless it is open
 * already, and returns what the row then shows.
 */
export async function openRow(page: Page, title: string): Promise<Locator> {
  const row = page.getByRole('button', {name: title, exact: true})
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click()
  return page.getByRole('region', {name: title, exact: true})
}
