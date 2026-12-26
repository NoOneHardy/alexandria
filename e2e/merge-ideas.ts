import {expect, type Page} from '@playwright/test'
import {addToMerge} from './add-to-merge.ts'
import {openMerge} from './open-merge.ts'
import {readIdeaId} from './read-idea-id.ts'

// Starts from the Idea list and ends on the new Idea. The Ideas have one Idea
// Type, which the new one then gets. It searches for the first Title, since the
// list shows one group at a time and a search shows all.
export async function mergeIdeas(
  page: Page,
  {
    titles: [first = '', ...others],
    merged,
    coreStatement
  }: {titles: string[]; merged: string; coreStatement: string}
): Promise<void> {
  await page
    .getByRole('searchbox', {name: 'Search Ideas', exact: true})
    .fill(first)
  await page.goto(`/ideas/${await readIdeaId(page, first)}`)
  await openMerge(page)
  for (const title of others) await addToMerge(page, title)
  await page.getByLabel('Title', {exact: true}).fill(merged)
  await page.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await page
    .getByRole('button', {
      name: `Merge ${String(others.length + 1)} Ideas …`,
      exact: true
    })
    .click()
  await page.getByRole('button', {name: 'Merge for good', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: merged, exact: true})
  ).toBeVisible()
}
