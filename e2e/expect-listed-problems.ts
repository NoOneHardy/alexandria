import {expect, type Page} from '@playwright/test'

/** The Problems list shows exactly these Titles, in this order. */
export async function expectListedProblems(
  page: Page,
  titles: string[]
): Promise<void> {
  const rows = page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link')
  await expect(rows).toHaveCount(titles.length)
  for (const [index, title] of titles.entries()) {
    await expect(rows.nth(index)).toHaveAccessibleName(title)
  }
}
