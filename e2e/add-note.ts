import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'
import {writeNote} from './write-note.ts'

/** Adds a Note short enough to be shown whole to the shown Idea. */
export async function addNote(page: Page, text: string): Promise<void> {
  await writeNote(page, text)
  const notes = await openRow(page, 'Notes')
  await notes.getByRole('button', {name: 'Add Note', exact: true}).click()
  await expect(
    notes
      .getByRole('list', {name: 'Notes', exact: true})
      .getByText(text, {exact: true})
  ).toBeVisible()
}
