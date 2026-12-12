import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person asks a Blocking Question, answers, revises, reopens and rewords it', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  const question = `${KETTLE_QUESTION} ${run}`
  const reworded = `Who shares a kettle at home? ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await page.getByRole('link', {name: title, exact: true}).click()
  const questions = page.getByRole('list', {name: 'Questions', exact: true})

  await page.getByLabel('New Question', {exact: true}).fill(question)
  await page
    .getByRole('checkbox', {
      name: 'Blocking: it must be answered before the Idea can be Shaped',
      exact: true
    })
    .check()
  await page.getByRole('button', {name: 'Add Question', exact: true}).click()
  await expect(
    questions.getByRole('checkbox', {
      name: `Blocking: ${question}`,
      exact: true
    })
  ).toBeChecked()
  await expect(questions.getByText('Open', {exact: true})).toBeVisible()
  await expect(page.getByLabel('New Question', {exact: true})).toHaveValue('')

  await page
    .getByRole('button', {name: `Answer ${question}`, exact: true})
    .click()
  await expect(page.getByLabel('Answer', {exact: true})).toBeFocused()
  await page.keyboard.type(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(
    questions.getByText(`Answer: ${KETTLE_ANSWER}`, {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {
      name: `Revise the answer to ${question}`,
      exact: true
    })
  ).toBeFocused()

  await page
    .getByRole('button', {
      name: `Revise the answer to ${question}`,
      exact: true
    })
    .click()
  await page
    .getByLabel('Answer', {exact: true})
    .fill('Only the flatmates who drink tea')
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(
    questions.getByText('Answer: Only the flatmates who drink tea', {
      exact: true
    })
  ).toBeVisible()

  await page
    .getByRole('button', {name: `Reopen ${question}`, exact: true})
    .click()
  await expect(questions.getByText('Open', {exact: true})).toBeVisible()
  await expect(
    page.getByRole('button', {name: `Answer ${question}`, exact: true})
  ).toBeFocused()

  await page
    .getByRole('button', {name: `Edit ${question}`, exact: true})
    .click()
  await page.getByLabel('Question', {exact: true}).fill(reworded)
  await page.getByRole('button', {name: 'Save Question', exact: true}).click()
  await expect(questions.getByText(reworded, {exact: true})).toBeVisible()

  await questions
    .getByRole('checkbox', {name: `Blocking: ${reworded}`, exact: true})
    .uncheck()
  await page.reload()
  await expect(
    questions.getByRole('checkbox', {
      name: `Blocking: ${reworded}`,
      exact: true
    })
  ).not.toBeChecked()
})
