import {expect, type Page} from '@playwright/test'

/** Finds an Idea by its Title and adds it to the Merge shown. */
export async function addToMerge(page: Page, title: string): Promise<void> {
  const search = page.getByRole('searchbox', {
    name: 'Search Ideas to merge',
    exact: true
  })
  await search.fill(title)
  await search.press('Enter')
  await expect(
    page.getByRole('button', {
      name: `Leave “${title}” out of the Merge`,
      exact: true
    })
  ).toBeVisible()
}
