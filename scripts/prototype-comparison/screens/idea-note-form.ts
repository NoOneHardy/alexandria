import {buildDraftFormScreen} from './build-draft-form-screen.ts'

/** The form for a new Note. */
export const ideaNoteFormScreen = buildDraftFormScreen({
  name: 'idea-note-form',
  row: 'Notes',
  open: async (page) => {
    await page.getByRole('button', {name: 'Write a Note', exact: true}).click()
  },
  save: 'Add Note',
  hasHint: true
})
