import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/** Writes the First Step of the shown Idea, which has none yet. */
export async function saveFirstStep(
  page: Page,
  firstStep: string
): Promise<void> {
  const row = await openRow(page, 'First Step')
  await row
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()
  await row
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill(firstStep)
  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await expect(row.getByText(firstStep, {exact: true})).toBeVisible()
}
