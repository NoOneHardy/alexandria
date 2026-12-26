import {chooseForIdea} from './choose-for-idea.ts'
import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {startDeletingShownIdea} from './start-deleting-shown-idea.ts'
import {getMessage} from './get-message.ts'

test('a person cancels deleting an Idea, then deletes it and its Problem is left unlinked', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })
  const confirmation = page.getByRole('dialog', {
    name: `Delete “${title}”?`,
    exact: true
  })

  await startDeletingShownIdea(page)
  await expect(
    confirmation.getByText(
      'Its Questions, Assumptions, Notes and History go with it. This can’t be undone.',
      {exact: true}
    )
  ).toBeVisible()
  await confirmation.getByRole('button', {name: 'Keep it', exact: true}).click()
  await expect(confirmation).toBeHidden()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()

  await startDeletingShownIdea(page)
  await confirmation
    .getByRole('button', {name: 'Delete for good', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  const message = getMessage(page, `“${title}” deleted`)
  await expect(message).toBeVisible()
  await expect(
    message.getByRole('button', {name: 'Undo', exact: true})
  ).toHaveCount(0)
  await expect(page.getByRole('link', {name: title, exact: true})).toBeHidden()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await page.getByRole('link', {name: problem, exact: true}).click()
  await expect(
    page.getByText('No Ideas yet. The first one starts this street.', {
      exact: true
    })
  ).toBeVisible()
})

test('a person deleting an Idea someone renamed meanwhile is told it was not deleted and reloads it', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const renamed = `${title} renamed`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  const elsewhere = await page.context().newPage()
  await elsewhere.goto(page.url())
  await chooseForIdea(elsewhere, 'Rename')
  await elsewhere
    .getByRole('textbox', {name: 'Title', exact: true})
    .fill(renamed)
  await elsewhere.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    elsewhere.getByRole('heading', {name: renamed, exact: true})
  ).toBeVisible()

  const confirmation = await startDeletingShownIdea(page)
  await confirmation
    .getByRole('button', {name: 'Delete for good', exact: true})
    .click()
  await expect(
    page.getByText(
      'Ada Lovelace changed the Title here while you had the Idea open, so your change was not saved.',
      {exact: true}
    )
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'Load the new version', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: renamed, exact: true})
  ).toBeVisible()
})
