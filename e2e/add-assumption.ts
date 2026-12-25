import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/** Adds an Assumption to the shown Idea. */
export async function addAssumption(page: Page, text: string): Promise<void> {
  const assumptions = await openRow(page, 'Assumptions')
  await assumptions
    .getByRole('button', {name: 'Add an Assumption', exact: true})
    .click()
  await assumptions.getByLabel('New Assumption', {exact: true}).fill(text)
  await assumptions
    .getByRole('button', {name: 'Add Assumption', exact: true})
    .click()
  await expect(
    assumptions
      .getByRole('list', {name: 'Assumptions', exact: true})
      .getByText(text, {exact: true})
  ).toBeVisible()
}
