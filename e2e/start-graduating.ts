import {expect, type Locator, type Page} from '@playwright/test'

/** Types the link for the Ready Idea shown and opens the confirmation. */
export async function startGraduating(
  page: Page,
  link: string
): Promise<Locator> {
  await page
    .getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
    .fill(link)
  await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
  const confirmation = page.getByRole('dialog')
  await expect(confirmation).toBeVisible()
  return confirmation
}
