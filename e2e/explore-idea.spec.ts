import {expect, test} from '@playwright/test'
import {addProblem} from './add-problem.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'

test('a person links a Problem to a Spark, moves it to Explored and back', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)

  await page.getByLabel('Title', {exact: true}).fill(title)

  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await addProblem(page, problem)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Needed for Explored', exact: true})
      .getByRole('listitem')
  ).toHaveText(['Link a Problem'])
  await page.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  await expect(
    page.getByRole('combobox', {name: 'Problem to link', exact: true})
  ).toBeFocused()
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
      .getByRole('list', {name: 'Needed for Shaped', exact: true})
      .getByRole('listitem')
  ).toHaveText([
    'Link a Problem',
    'Choose the Scale',
    'No Blocking Question is open'
  ])

  await chooseMoveBackOrShelve(page, 'Move back to Spark')
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
})
