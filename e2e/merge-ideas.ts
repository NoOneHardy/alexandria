import {expect, type Page} from '@playwright/test'

// Starts from the Idea list and ends on the new Idea.
export async function mergeIdeas(
  page: Page,
  {
    titles,
    merged,
    coreStatement
  }: {titles: string[]; merged: string; coreStatement: string}
): Promise<void> {
  const form = page.getByRole('region', {name: 'Merge Ideas', exact: true})
  await page.getByRole('button', {name: 'Merge Ideas', exact: true}).click()
  for (const title of titles) {
    await page
      .getByRole('checkbox', {name: `Select to merge: ${title}`, exact: true})
      .check()
  }
  await form.getByLabel('Title', {exact: true}).fill(merged)
  await form.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await form.getByRole('combobox', {name: 'Idea Type', exact: true}).click()
  await page.getByRole('option', {name: 'Software', exact: true}).click()
  await form
    .getByRole('button', {name: 'Merge into a new Spark', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: merged, exact: true})
  ).toBeVisible()
}
