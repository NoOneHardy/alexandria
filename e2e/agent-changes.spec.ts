import {showIdeaGroup} from './show-idea-group.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {addQuestionOverMcp} from './add-question-over-mcp.ts'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

test('a row that an Agent changed since the last visit is marked as new until the Idea is opened again', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  const questions = page.getByRole('button', {name: 'Questions', exact: true})
  await expect(questions).toBeVisible()

  await addQuestionOverMcp(page, `${KETTLE_QUESTION} ${run}`)
  await showIdeaGroup(page, 'Spark')
  await page.getByRole('link', {name: title, exact: true}).click()

  await expect(
    page.getByRole('button', {name: 'Questions new', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Assumptions', exact: true})
  ).toBeVisible()

  await page.reload()

  await expect(questions).toBeVisible()
})
