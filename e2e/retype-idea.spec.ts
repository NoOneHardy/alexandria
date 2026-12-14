import {expect, type Page, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

async function retypeTo(page: Page, ideaType: string): Promise<void> {
  await page.getByRole('combobox', {name: 'Idea Type', exact: true}).click()
  await page.getByRole('option', {name: ideaType, exact: true}).click()
  await page
    .getByRole('button', {name: 'Change Idea Type', exact: true})
    .click()
  await expect(
    page.getByText(`Idea Type: ${ideaType}`, {exact: true})
  ).toBeVisible()
}

test('a person retypes an Explored Idea to Other and back, and it returns as a Spark with its Problem', async ({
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

  await retypeTo(page, 'Other')
  await expect(
    page.getByRole('heading', {name: 'Stage', exact: true})
  ).toBeHidden()

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Other', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()

  await page.getByRole('link', {name: title, exact: true}).click()
  await retypeTo(page, 'Business')
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
})
