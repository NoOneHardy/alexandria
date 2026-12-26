import type {Page} from '@playwright/test'

/** Opens the menu of a button and chooses one of its entries. */
export async function chooseFromMenu(
  page: Page,
  button: string,
  entry: string
): Promise<void> {
  await page.getByRole('button', {name: button, exact: true}).click()
  await page.getByRole('menuitem', {name: entry, exact: true}).click()
}
