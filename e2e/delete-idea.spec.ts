import {expect, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person cancels deleting an Idea, then deletes it and its Problem is left unlinked', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })
  const confirmation = page.getByRole('dialog', {
    name: 'Delete this Idea?',
    exact: true
  })

  await page.getByRole('button', {name: 'Delete Idea', exact: true}).click()
  await confirmation.getByRole('button', {name: 'Cancel', exact: true}).click()
  await expect(confirmation).toBeHidden()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()

  await page.getByRole('button', {name: 'Delete Idea', exact: true}).click()
  await confirmation.getByRole('button', {name: 'Delete', exact: true}).click()
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('link', {name: title, exact: true})).toBeHidden()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await page.getByRole('link', {name: problem, exact: true}).click()
  await expect(
    page.getByRole('button', {name: 'Delete Problem', exact: true})
  ).toBeVisible()
})
