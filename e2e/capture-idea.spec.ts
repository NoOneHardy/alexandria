import {getIdeaGroup} from './get-idea-group.ts'
import {openRow} from './open-row.ts'
import {expect, test} from '@playwright/test'
import {expectCapturedIdea} from './expect-captured-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'
import {getScaleChoice} from './get-scale-choice.ts'

test('a person captures a Spark from the keyboard and sees it in the list', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()

  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', {name: 'Capture', exact: true}).focus()
  await page.keyboard.press('Enter')

  const entry = page
    .getByRole('list', {name: 'Spark', exact: true})
    .getByRole('listitem')
    .filter({hasText: title})
  await expect(
    entry.getByRole('link', {name: title, exact: true})
  ).toBeVisible()
  await expect(entry.getByText(idea, {exact: true})).toBeVisible()
  await expect(
    entry.getByRole('img', {name: 'Software, Spark', exact: true})
  ).toBeVisible()
})

test('a person captures a Spark with its Scale', async ({page}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)

  await page.getByLabel('Title', {exact: true}).fill(title)
  await page
    .getByLabel('Core Statement', {exact: true})
    .fill(`${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('combobox', {name: 'Scale', exact: true}).click()
  await page.getByRole('option', {name: 'Large', exact: true}).click()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await expectCapturedIdea(page, title)
  await page
    .getByRole('list', {name: 'Spark', exact: true})
    .getByRole('link', {name: title, exact: true})
    .click()

  await openRow(page, 'Scale')
  await expect(getScaleChoice(page, 'Large')).toBeChecked()
})

test('a person captures an Other Idea outside the Lifecycle', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `Rain ${run}`
  await logInAndOpenIdeas(page)

  await page.getByLabel('Title', {exact: true}).fill(title)
  await page
    .getByLabel('Core Statement', {exact: true})
    .fill(`A stray thought about rain ${run}`)
  await page.getByRole('radio', {name: 'Other', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await getIdeaGroup(page, 'Other').click()
  await expect(
    page
      .getByRole('list', {name: 'Other', exact: true})
      .getByRole('listitem')
      .filter({hasText: title})
      .getByRole('img', {name: 'Other', exact: true})
  ).toBeVisible()
})

test('a person is told to choose an Idea Type before capturing', async ({
  page
}) => {
  await logInAndOpenIdeas(page)

  await page.getByLabel('Title', {exact: true}).fill('Untyped')
  await page
    .getByLabel('Core Statement', {exact: true})
    .fill('Missing its type')
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(page.getByRole('alert')).toHaveText('Choose an Idea Type.')
})

test('a person lists Questions and Assumptions one per entry from the keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const longQuestion = `${LONG_KETTLE_QUESTION} ${run}`
  const question = `${KETTLE_QUESTION} ${run}`
  const assumption = `${KETTLE_ASSUMPTION} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()

  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(longQuestion)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.press('Shift+Enter')
  await expect(page.getByLabel('Question 3', {exact: true})).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(page.getByLabel('Question 3', {exact: true})).toHaveCount(0)
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.type(question)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 3', {exact: true})).toBeFocused()

  await page
    .getByRole('button', {name: 'Add an Assumption', exact: true})
    .click()
  await expect(page.getByLabel('Assumption 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_ASSUMPTION)
  await page.keyboard.insertText(`\n${run}`)
  await expect(page.getByLabel('Assumption 1', {exact: true})).toHaveValue(
    assumption
  )
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await expectCapturedIdea(page, title)
  await page.getByRole('link', {name: title, exact: true}).click()

  const questions = page.getByRole('list', {name: 'Questions', exact: true})
  await expect(questions.getByRole('listitem')).toHaveCount(2)
  await expect(questions.getByText(longQuestion, {exact: true})).toBeVisible()
  await expect(questions.getByText(question, {exact: true})).toBeVisible()
  await openRow(page, 'Assumptions')
  await expect(
    page
      .getByRole('list', {name: 'Assumptions', exact: true})
      .getByText(assumption, {exact: true})
  ).toBeVisible()
})

test('a person removes a listed Question with its remove button', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_QUESTION)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.type(LONG_KETTLE_QUESTION)

  await page
    .getByRole('button', {name: 'Remove Question 2', exact: true})
    .click()

  await expect(page.getByLabel('Question 2', {exact: true})).toHaveCount(0)
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await expect(page.getByLabel('Question 1', {exact: true})).toHaveValue(
    KETTLE_QUESTION
  )
})

test('a person is told which Question is over the limit', async ({page}) => {
  await logInAndOpenIdeas(page)
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await expect(page.getByLabel('Question 1', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_QUESTION)
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Question 2', {exact: true})).toBeFocused()
  await page.keyboard.insertText(LONG_KETTLE_QUESTION.repeat(2))
  await page.keyboard.press('Tab')

  await expect(page.getByLabel('Question 2', {exact: true})).toHaveAttribute(
    'aria-invalid',
    'true'
  )
  await expect(page.getByLabel('Question 1', {exact: true})).toHaveAttribute(
    'aria-invalid',
    'false'
  )
  await expect(
    page.getByText('Keep each Question to 300 characters or fewer.', {
      exact: true
    })
  ).toBeVisible()
})
