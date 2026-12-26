import {expect, type Locator, type Page} from '@playwright/test'
import {getCaptureArrow} from './get-capture-arrow.ts'

/** Opens the form for a new Problem from the header and returns it. */
export async function openAddProblem(page: Page): Promise<Locator> {
  await getCaptureArrow(page).click()
  await page.getByRole('menuitem', {name: 'Add a Problem', exact: true}).click()
  const form = page.getByRole('dialog', {name: 'Add a Problem', exact: true})
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()
  return form
}
