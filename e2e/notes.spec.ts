import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person adds a note and reads it in the history after the capture, with their name and the time', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  const note = `${KETTLE_NOTE} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const history = page.getByRole('list', {
    name: 'Notes and history',
    exact: true
  })

  await page.getByLabel('New note', {exact: true}).fill('a'.repeat(5001))
  await page.getByRole('button', {name: 'Add note', exact: true}).click()
  await expect(
    page.getByText('Keep it to 5000 characters or fewer.', {exact: true})
  ).toBeVisible()

  await page.getByLabel('New note', {exact: true}).fill(note)
  await page.getByRole('button', {name: 'Add note', exact: true}).click()

  const entries = history.getByRole('listitem')
  await expect(entries).toHaveCount(2)
  await expect(
    entries.nth(0).getByText(`Captured the Idea: ${idea}`, {exact: true})
  ).toBeVisible()
  await expect(entries.nth(1).getByText(note, {exact: true})).toBeVisible()
  await expect(entries.nth(1)).toContainText('Ada Lovelace')
  await expect(entries.nth(1).locator('time')).toHaveAttribute(
    'datetime',
    /^\d{4}-\d{2}-\d{2}T/
  )
  await expect(history.getByRole('button')).toHaveCount(0)
  await expect(page.getByLabel('New note', {exact: true})).toHaveValue('')

  await page.reload()
  await expect(
    history.getByRole('listitem').nth(1).getByText(note, {exact: true})
  ).toBeVisible()
})

test('a person adds a note to a Graduated Idea', async ({page}) => {
  const run = randomSuffix()
  await logInAndCaptureReadyIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await page
    .getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
    .fill(KETTLE_REPOSITORY_LINK)
  await page.getByRole('button', {name: 'Graduate', exact: true}).click()
  await expect(
    page.getByText('Current stage: Graduated', {exact: true})
  ).toBeVisible()

  await page.getByLabel('New note', {exact: true}).fill(`${KETTLE_NOTE} ${run}`)
  await page.getByRole('button', {name: 'Add note', exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Notes and history', exact: true})
      .getByRole('listitem')
      .last()
      .getByText(`${KETTLE_NOTE} ${run}`, {exact: true})
  ).toBeVisible()
})
