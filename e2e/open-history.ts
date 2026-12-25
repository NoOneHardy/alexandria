import type {Locator, Page} from '@playwright/test'

/** Opens the History of the shown Idea and returns its panel. */
export async function openHistory(page: Page): Promise<Locator> {
  // Its name goes on with how many changes there are.
  await page
    .getByRole('button')
    .filter({has: page.getByText('History', {exact: true})})
    .click()
  return page.getByRole('dialog', {name: 'History', exact: true})
}
