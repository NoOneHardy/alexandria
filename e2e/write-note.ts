import type {Locator, Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/**
 * Writes a Note on the shown Idea without adding it, and returns the field it
 * stands in.
 */
export async function writeNote(page: Page, text: string): Promise<Locator> {
  const notes = await openRow(page, 'Notes')
  await notes.getByRole('button', {name: 'Write a Note', exact: true}).click()
  const field = notes.getByRole('textbox', {name: 'New Note', exact: true})
  await field.fill(text)
  return field
}
