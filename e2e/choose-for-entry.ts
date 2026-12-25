import type {Page} from '@playwright/test'

/**
 * Chooses an entry of the menu of a Question or an Assumption, such as
 * "Reword". The row of that part has to be open.
 */
export async function chooseForEntry(
  page: Page,
  text: string,
  entry: string
): Promise<void> {
  await page
    .getByRole('button', {name: `More for “${text}”`, exact: true})
    .click()
  await page.getByRole('menuitem', {name: entry, exact: true}).click()
}
