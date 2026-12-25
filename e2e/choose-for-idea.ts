import type {Page} from '@playwright/test'

/** Chooses an entry of the menu "More for this Idea", such as "Rename". */
export async function chooseForIdea(page: Page, entry: string): Promise<void> {
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await page.getByRole('menuitem', {name: entry, exact: true}).click()
}
