import {expect, type Page} from '@playwright/test'

export async function renameShownIdea(
  page: Page,
  title: string
): Promise<void> {
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await page.getByRole('menuitem', {name: 'Rename', exact: true}).click()
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(title)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {name: title, exact: true, level: 1})
  ).toBeVisible()
}
