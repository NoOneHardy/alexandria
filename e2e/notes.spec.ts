import {expect} from '@playwright/test'
import {test} from './test.ts'
import {addNote} from './add-note.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {openNewIdea} from './open-new-idea.ts'
import {openRow} from './open-row.ts'
import {LONG_KETTLE_NOTE} from './long-kettle-note.ts'
import {writeNote} from './write-note.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person adds Notes and reads them on the Idea, newest first, with who wrote them and the day', async ({
  page
}) => {
  const run = randomSuffix()
  const note = `${KETTLE_NOTE} ${run}`
  await openNewIdea(page, run)
  const row = page.getByRole('button', {name: 'Notes', exact: true})
  await expect(row).toHaveAccessibleDescription('None yet')
  const notes = await openRow(page, 'Notes')
  const writeButton = notes.getByRole('button', {
    name: 'Write a Note',
    exact: true
  })
  const text = notes.getByRole('textbox', {name: 'New Note', exact: true})
  const addButton = notes.getByRole('button', {name: 'Add Note', exact: true})

  await writeButton.click()
  await expect(text).toBeFocused()
  await text.fill('a'.repeat(5001))
  await addButton.click()
  await expect(
    notes.getByText('Keep it to 5000 characters or fewer.', {exact: true})
  ).toBeVisible()
  await text.fill(note)
  await addButton.click()

  await expect(getMessage(page, 'Note added')).toBeVisible()
  await expect(writeButton).toBeFocused()
  await addNote(page, `A second Note ${run}`)
  const entries = notes
    .getByRole('list', {name: 'Notes', exact: true})
    .getByRole('listitem')
  await expect(entries).toHaveCount(2)
  await expect(entries.nth(0)).toContainText(`A second Note ${run}`)
  await expect(entries.nth(1)).toContainText(note)
  await expect(entries.nth(1)).toContainText('You · today')
  await expect(entries.nth(1).locator('time')).toHaveAttribute(
    'datetime',
    /^\d{4}-\d{2}-\d{2}T/
  )

  await page.reload()
  await expect(row).toHaveAccessibleDescription('2, last today')
})

test('a long Note is shortened until a person asks for all of it, and older Notes wait behind a button', async ({
  page
}) => {
  const run = randomSuffix()
  await openNewIdea(page, run)
  const notes = await openRow(page, 'Notes')
  await writeNote(page, LONG_KETTLE_NOTE)
  await notes.getByRole('button', {name: 'Add Note', exact: true}).click()

  await expect(
    notes.getByRole('button', {name: 'Show all', exact: true})
  ).toBeVisible()
  await expect(notes.getByText(LONG_KETTLE_NOTE, {exact: true})).toHaveCount(0)
  await notes.getByRole('button', {name: 'Show all', exact: true}).click()
  await expect(notes.getByText(LONG_KETTLE_NOTE, {exact: true})).toBeVisible()

  await addNote(page, 'It sings')
  await expect(notes.getByText(LONG_KETTLE_NOTE, {exact: true})).toBeVisible()
  await addNote(page, 'It hums')
  await addNote(page, 'It whistles')
  const entries = notes.getByRole('listitem')
  await expect(entries).toHaveCount(3)
  await notes
    .getByRole('button', {name: 'Show 1 older Note', exact: true})
    .click()
  await expect(entries).toHaveCount(4)
  await expect(entries.nth(3)).toBeFocused()
})

test('a person adds a Note to a Graduated Idea', async ({page}) => {
  const run = randomSuffix()
  await logInAndCaptureGraduatedIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })

  await addNote(page, `${KETTLE_NOTE} ${run}`)
})
