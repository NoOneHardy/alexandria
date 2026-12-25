import type {Page} from '@playwright/test'

// An Idea beyond Spark keeps moving back and shelving behind one button.
export async function chooseMoveBackOrShelve(
  page: Page,
  choice: string
): Promise<void> {
  await page
    .getByRole('button', {name: 'Move back or shelve', exact: true})
    .click()
  await page.getByRole('menuitem', {name: choice, exact: true}).click()
}
