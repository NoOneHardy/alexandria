import type {Locator, Page} from '@playwright/test'

/** Opens the confirmation that asks before the shown Idea is deleted. */
export async function startDeletingShownIdea(page: Page): Promise<Locator> {
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await page.getByRole('menuitem', {name: 'Delete …', exact: true}).click()
  return page.getByRole('dialog')
}
