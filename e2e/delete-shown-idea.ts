import {expect, type Page} from '@playwright/test'

export async function deleteShownIdea(page: Page): Promise<void> {
  await page.getByRole('button', {name: 'Delete Idea', exact: true}).click()
  await page
    .getByRole('dialog', {name: 'Delete this Idea?', exact: true})
    .getByRole('button', {name: 'Delete', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: 'Ideas', exact: true})
  ).toBeVisible()
}
