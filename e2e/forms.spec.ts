import {addAssumption} from './add-assumption.ts'
import {chooseForEntry} from './choose-for-entry.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {expect, test, type Route} from '@playwright/test'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {openCapture} from './open-capture.ts'
import {openNewIdea} from './open-new-idea.ts'
import {openRow} from './open-row.ts'
import {writeNote} from './write-note.ts'
import {randomSuffix} from './random-suffix.ts'

const NOTES_ROUTE = '**/api/ideas/*/notes'

test('a person sees no error on an untouched form, and every error once they submit it', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  const errors = [
    page.getByText('Name the Idea in a few words.', {exact: true}),
    page.getByText('Write what the Idea is.', {exact: true}),
    page.getByText('Choose an Idea Type.', {exact: true})
  ]
  for (const error of errors) await expect(error).toBeHidden()

  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  for (const error of errors) await expect(error).toBeVisible()
})

test('a person sees outlined fields on the Ideas and the Problems pages', async ({
  page
}) => {
  const outlined = /mat-form-field-appearance-outline/
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await expect(
    page.locator('mat-form-field', {
      has: page.getByLabel('Title', {exact: true})
    })
  ).toHaveClass(outlined)
  await form.getByRole('button', {name: 'Cancel', exact: true}).click()

  await page.getByRole('link', {name: 'Problems', exact: true}).click()
  await page.getByRole('button', {name: 'Add a Problem', exact: true}).click()
  await expect(
    page.locator('mat-form-field', {
      has: page.getByLabel('Problem statement', {exact: true})
    })
  ).toHaveClass(outlined)
})

test('a person has the spaces around a Title left out of its count and limit', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await openCapture(page)
  const title = page.getByLabel('Title', {exact: true})

  await title.fill(`  ${KETTLE_TITLE}  `)
  await expect(
    page.getByText(`${String(KETTLE_TITLE.length)} / 60`, {exact: true})
  ).toBeVisible()

  await title.fill(` ${'x'.repeat(60)} `)
  await title.blur()
  await expect(page.getByText('60 / 60', {exact: true})).toBeVisible()
  await expect(
    page.getByText('Keep it to 60 characters or fewer.', {exact: true})
  ).toBeHidden()
})

test('a person sees how much of an Assumption note they used', async ({
  page
}) => {
  const run = randomSuffix()
  const assumption = `People tell the kettle how they take tea ${run}`
  await openNewIdea(page, run)
  await addAssumption(page, assumption)
  await chooseForEntry(page, assumption, 'Change state or note')

  await page.getByLabel('Note', {exact: true}).fill(` ${KETTLE_NOTE} `)

  await expect(
    page.getByText(
      `${String(KETTLE_NOTE.length)} / ${String(ASSUMPTION_NOTE_MAX_LENGTH)}`,
      {exact: true}
    )
  ).toBeVisible()
})

test('a person is told on the field to write the Problem statement', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await page.getByRole('button', {name: 'Add a Problem', exact: true}).click()

  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()

  await expect(
    page.getByText('Write what the Problem is.', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByText('The Problem was not added. Try again.', {exact: true})
  ).toBeHidden()
})

test('a person finds the Problem form closed once the Problem is added, and empty when they add another', async ({
  page
}) => {
  const problemTitle = `${KETTLE_PROBLEM_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()

  await addProblem(page, problemTitle)

  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problemTitle, exact: true})
  ).toBeVisible()
  const form = page.getByRole('form', {name: 'Add a Problem', exact: true})
  await expect(form).toBeHidden()
  const addButton = page.getByRole('button', {
    name: 'Add a Problem',
    exact: true
  })
  await expect(addButton).toBeFocused()

  await addButton.click()
  await expect(form.getByLabel('Title', {exact: true})).toHaveValue('')
  await expect(form.getByLabel('Problem statement', {exact: true})).toHaveValue(
    ''
  )
})

test('a person submitting a note twice while it saves adds it once, and the button keeps focus', async ({
  page
}) => {
  const run = randomSuffix()
  const note = `${KETTLE_NOTE} ${run}`
  await openNewIdea(page, run)
  let releaseSave = (): void => undefined
  const saveHeld = new Promise<void>((resolve) => {
    releaseSave = resolve
  })
  await page.route(NOTES_ROUTE, async (route: Route) => {
    await saveHeld
    await route.continue()
  })
  const notes = await openRow(page, 'Notes')
  const writeButton = notes.getByRole('button', {
    name: 'Write a Note',
    exact: true
  })
  const savingButton = notes.getByRole('button', {
    name: 'Saving …',
    exact: true
  })

  await writeNote(page, note)
  await notes.getByRole('button', {name: 'Add Note', exact: true}).focus()
  await page.keyboard.press('Enter')
  await expect(savingButton).toHaveAttribute('aria-disabled', 'true')
  await expect(savingButton).toBeFocused()
  await page.keyboard.press('Enter')
  releaseSave()

  await expect(notes.getByText(note, {exact: true})).toHaveCount(1)
  await expect(writeButton).toBeFocused()
})

test('a person keeps their note when it could not be saved', async ({page}) => {
  const run = randomSuffix()
  const note = `${KETTLE_NOTE} ${run}`
  await openNewIdea(page, run)
  await page.route(NOTES_ROUTE, (route: Route) => route.abort())

  const notes = await openRow(page, 'Notes')
  const text = await writeNote(page, note)
  await notes.getByRole('button', {name: 'Add Note', exact: true}).click()

  await expect(
    notes.getByText('The change was not saved. What you wrote is still here.', {
      exact: true
    })
  ).toBeVisible()
  await expect(text).toHaveValue(note)
})

test('a person renaming to a taken Title is told on the Title field until they change it', async ({
  page
}) => {
  const run = randomSuffix()
  const takenTitle = `${KETTLE_TITLE} ${run}`
  const title = `Second kettle ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, takenTitle, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, title, `A second kettle ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  const titleField = page.getByRole('textbox', {name: 'Title', exact: true})
  const taken = page.getByText('Another Idea already has this Title.', {
    exact: true
  })

  await chooseForIdea(page, 'Rename')
  await titleField.fill(takenTitle)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(taken).toBeVisible()
  await expect(titleField).toHaveAttribute('aria-invalid', 'true')

  await titleField.press('End')
  await titleField.pressSequentially(' too')
  await expect(taken).toBeHidden()
})
