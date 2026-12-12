import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person links an Idea to a Problem, unlinks it and then deletes the Problem', async ({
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
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByRole('list', {name: 'Problems', exact: true}).getByRole('link')
  ).toHaveText([problem])

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()
  await page
    .getByRole('combobox', {name: 'Problem to link', exact: true})
    .click()
  await page.getByRole('option', {name: problem, exact: true}).click()
  await page.getByRole('button', {name: 'Link Problem', exact: true}).click()
  const linkedProblems = page.getByRole('list', {name: 'Problems', exact: true})
  await expect(
    linkedProblems.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()

  await linkedProblems.getByRole('link', {name: problem, exact: true}).click()
  await expect(
    page.getByRole('heading', {name: problem, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Linked Ideas', exact: true})
      .getByRole('link')
  ).toHaveText([title])
  await expect(
    page.getByText('Unlink every Idea before deleting this Problem.', {
      exact: true
    })
  ).toBeVisible()

  await page.getByRole('link', {name: title, exact: true}).click()
  await page
    .getByRole('button', {name: `Unlink ${problem}`, exact: true})
    .click()
  await expect(
    page.getByText('No Problem is linked yet.', {exact: true})
  ).toBeVisible()

  await page.goBack()
  await page.reload()
  await page.getByRole('button', {name: 'Delete Problem', exact: true}).click()
  await page
    .getByRole('dialog', {name: 'Delete this Problem?', exact: true})
    .getByRole('button', {name: 'Delete', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: 'Problems', exact: true})
  ).toBeVisible()
  await page.getByLabel('Search Problems', {exact: true}).fill(run)
  await expect(
    page.getByText('No Problem matches the search.', {exact: true})
  ).toBeVisible()
})
