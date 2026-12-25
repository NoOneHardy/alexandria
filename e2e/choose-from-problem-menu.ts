import type {Page} from '@playwright/test'

export async function chooseFromProblemMenu(
  page: Page,
  entry: 'Rename' | 'Rewrite the statement' | 'Delete …'
): Promise<void> {
  await page
    .getByRole('button', {name: 'More for this Problem', exact: true})
    .click()
  await page.getByRole('menuitem', {name: entry, exact: true}).click()
}
