import {expect, type Locator, type Page} from '@playwright/test'

/** Presses "Capture" in the header and returns the form it opens. */
export async function openCapture(page: Page): Promise<Locator> {
  await page
    .getByRole('banner')
    .getByRole('button', {name: 'Capture', exact: true})
    .click()
  const form = page.getByRole('dialog', {
    name: 'Capture an Idea',
    exact: true
  })
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  return form
}
