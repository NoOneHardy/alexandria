import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'

test('a person sets a Scale, answers a Blocking Question and moves an Explored Idea to Shaped', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const question = `${KETTLE_QUESTION} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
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
  await page.getByRole('link', {name: idea, exact: true}).click()
  await page
    .getByRole('combobox', {name: 'Problem to link', exact: true})
    .click()
  await page.getByRole('option', {name: problem, exact: true}).click()
  await page.getByRole('button', {name: 'Link Problem', exact: true}).click()
  await page
    .getByRole('button', {name: 'Move to Explored', exact: true})
    .click()
  await page.getByLabel('New Question', {exact: true}).fill(question)
  await page
    .getByRole('checkbox', {
      name: 'Blocking: it must be answered before the Idea can be Shaped',
      exact: true
    })
    .check()
  await page.getByRole('button', {name: 'Add Question', exact: true}).click()

  const missing = page
    .getByRole('list', {name: 'Still missing for Shaped:', exact: true})
    .getByRole('listitem')
  await expect(missing).toHaveText([
    'A Scale',
    'An answer to every Blocking Question'
  ])
  await expect(
    page.getByText('No Scale is set yet.', {exact: true})
  ).toBeVisible()

  await page.getByRole('combobox', {name: 'Scale', exact: true}).click()
  await page.getByRole('option', {name: 'Small', exact: true}).click()
  await page.getByRole('button', {name: 'Set Scale', exact: true}).click()
  await expect(page.getByText('Scale: Small', {exact: true})).toBeVisible()
  await expect(missing).toHaveText(['An answer to every Blocking Question'])

  await page
    .getByRole('button', {name: `Answer ${question}`, exact: true})
    .click()
  await page.getByLabel('Answer', {exact: true}).fill(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()

  await page
    .getByRole('button', {name: 'Move back to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
})
