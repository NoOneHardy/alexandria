import type {Page} from '@playwright/test'

/** Shelves the shown Idea, a Spark: it has no earlier stage to go back to. */
export async function shelveSpark(page: Page): Promise<void> {
  await page.getByRole('button', {name: 'Shelve', exact: true}).click()
  await page
    .getByRole('menuitem', {
      name: 'Shelve Park it. You can revive it any time.',
      exact: true
    })
    .click()
}
