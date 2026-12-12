import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person links a Problem to a Spark, moves it to Explored and back', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)

  await page.getByLabel('Title', {exact: true}).fill(title)

  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await page.getByLabel('Problem statement', {exact: true}).fill(problem)
  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()

  await expect(
    page.getByRole('list', {name: 'Still missing for Explored:', exact: true})
  ).toHaveText(['A linked Problem'])
  await expect(
    page.getByRole('button', {name: 'Move to Explored', exact: true})
  ).toHaveCount(0)

  await page
    .getByRole('combobox', {name: 'Problem to link', exact: true})
    .click()
  await page.getByRole('option', {name: problem, exact: true}).click()
  await page.getByRole('button', {name: 'Link Problem', exact: true}).click()
  await page
    .getByRole('button', {name: 'Move to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()

  await page
    .getByRole('button', {name: `Unlink ${problem}`, exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Still missing for Shaped:', exact: true})
      .getByRole('listitem')
  ).toHaveText(['A linked Problem', 'A Scale'])

  await page
    .getByRole('button', {name: 'Move back to Spark', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
})
