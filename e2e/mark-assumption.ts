import {expect, type Page} from '@playwright/test'
import {chooseForEntry} from './choose-for-entry.ts'
import {openRow} from './open-row.ts'

/** Sets the state of an Assumption of the shown Idea, and its note. */
export async function markAssumption(
  page: Page,
  assumption: string,
  state: 'Untested' | 'Confirmed' | 'Refuted',
  note = ''
): Promise<void> {
  const assumptions = await openRow(page, 'Assumptions')
  await chooseForEntry(page, assumption, 'Change state or note')
  await assumptions.getByRole('radio', {name: state, exact: true}).check()
  await assumptions.getByLabel('Note', {exact: true}).fill(note)
  await assumptions
    .getByRole('button', {name: 'Save state', exact: true})
    .click()
  await expect(
    assumptions.getByText(`State: ${state}`, {exact: true})
  ).toBeVisible()
}
