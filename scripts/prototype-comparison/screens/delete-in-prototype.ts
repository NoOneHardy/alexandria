import type {Page} from '@playwright/test'

/** Deletes the Idea or the Problem that the prototype shows. */
export async function deleteInPrototype(
  page: Page,
  shown: 'Idea' | 'Problem'
): Promise<void> {
  await page
    .getByRole('button', {name: `More for this ${shown}`, exact: true})
    .click()
  await page.locator('.menu button').filter({hasText: 'Delete'}).click()
  await page.locator('dialog[open] .btn.dang').click()
}
