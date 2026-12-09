import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {COLD_TEA} from './cold-tea.ts'
import {WHO_SHARES} from './who-shares.ts'
import {EVERYONE} from './everyone.ts'
import {WARM_KETTLE} from './warm-kettle.ts'

test('a person sets a Scale, answers a Blocking Question and moves an Explored Idea to Shaped', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${COLD_TEA} ${run}`
  const idea = `${WARM_KETTLE} ${run}`
  const question = `${WHO_SHARES} ${run}`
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
  await page.getByLabel('Answer', {exact: true}).fill(EVERYONE)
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
