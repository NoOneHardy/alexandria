import {expect, type Page} from '@playwright/test'

export async function captureIdea(
  page: Page,
  title: string,
  coreStatement: string
): Promise<void> {
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Spark', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
}
