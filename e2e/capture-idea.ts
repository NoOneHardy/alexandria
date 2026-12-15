import {expect, type Page} from '@playwright/test'

export async function captureIdea(
  page: Page,
  title: string,
  coreStatement: string
): Promise<void> {
  const form = page.getByRole('region', {name: 'Capture an Idea', exact: true})
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await form.getByRole('radio', {name: 'Software', exact: true}).check()
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Spark', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
}
