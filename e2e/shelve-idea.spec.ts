import {expect, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'

test('a person shelves an Explored Idea, finds it among the Shelved and revives it to Explored', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  await logInAndCaptureExploredIdea(page, {
    idea,
    problem: `${KETTLE_PROBLEM} ${run}`
  })

  await page.getByRole('button', {name: 'Shelve', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByText('Shelved from Explored.', {exact: true})
  ).toBeVisible()

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Shelved', exact: true})
      .getByRole('link', {name: idea, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Ideas', exact: true})
      .getByRole('link', {name: idea, exact: true})
  ).toBeHidden()

  await page
    .getByRole('list', {name: 'Shelved', exact: true})
    .getByRole('link', {name: idea, exact: true})
    .click()
  await page
    .getByRole('button', {name: 'Revive to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Shelve', exact: true})
  ).toBeVisible()
})
