import {expect} from '@playwright/test'
import {test} from './test.ts'
import {answerQuestion} from './answer-question.ts'
import {askQuestion} from './ask-question.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseForEntry} from './choose-for-entry.ts'
import {getMessage} from './get-message.ts'
import {openNewIdea} from './open-new-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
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
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const row = page.getByRole('button', {name: 'Questions', exact: true})
  const questions = page.getByRole('list', {name: 'Questions', exact: true})
  await expect(row).toHaveAccessibleDescription('None yet')

  await askQuestion(page, question, {blocking: true})
  await expect(questions.getByText('Blocking', {exact: true})).toBeVisible()
  await expect(getMessage(page, 'Question added')).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Ask a Question', exact: true})
  ).toBeFocused()

  const answerButton = page.getByRole('button', {
    name: `Answer: ${question}`,
    exact: true
  })
  await answerButton.click()
  const answer = page.getByRole('textbox', {
    name: `Answer: ${question}`,
    exact: true
  })
  await expect(answer).toBeFocused()
  await page.keyboard.type(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(questions.getByText(KETTLE_ANSWER, {exact: true})).toBeVisible()
  await expect(answer).toBeHidden()
  await expect(questions.getByText('Blocking', {exact: true})).toBeHidden()

  await getMessage(page, 'Answer saved')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(answerButton).toBeVisible()
  await answerQuestion(page, question, KETTLE_ANSWER)

  await chooseForEntry(page, question, 'Revise the answer')
  await expect(answer).toHaveValue(KETTLE_ANSWER)
  await answer.fill('Only the flatmates who drink tea')
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(
    questions.getByText('Only the flatmates who drink tea', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: `More for “${question}”`, exact: true})
  ).toBeFocused()

  await chooseForEntry(page, question, 'Reopen Sets the answer aside')
  await expect(answerButton).toBeVisible()
  await expect(getMessage(page, 'Question reopened')).toBeVisible()

  await chooseForEntry(page, question, 'Reword')
  await page.getByLabel('Reword the Question', {exact: true}).fill(reworded)
  await page.getByRole('button', {name: 'Save Question', exact: true}).click()
  await expect(questions.getByText(reworded, {exact: true})).toBeVisible()

  await chooseForEntry(page, reworded, 'Mark not Blocking')
  await expect(getMessage(page, 'Question is no longer Blocking')).toBeVisible()
  await expect(questions.getByText('Blocking', {exact: true})).toBeHidden()
  await page.reload()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
  await expect(questions.getByText(reworded, {exact: true})).toBeVisible()
  await expect(questions.getByText('Blocking', {exact: true})).toBeHidden()
  await row.click()
  await expect(row).toHaveAccessibleDescription('1 open, 0 answered')
})

test('Questions still open stand first, the Blocking ones before the others', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await askQuestion(page, 'Does it whistle?')
  await askQuestion(page, KETTLE_QUESTION)
  await answerQuestion(page, 'Does it whistle?', KETTLE_ANSWER)
  await askQuestion(page, 'Who pays for it?', {blocking: true})

  await expect(
    page
      .getByRole('list', {name: 'Questions', exact: true})
      .getByRole('listitem')
  ).toContainText(['Who pays for it?', KETTLE_QUESTION, 'Does it whistle?'])
})

test('a very long answer is shortened until all of it is asked for', async ({
  page
}) => {
  const run = randomSuffix()
  const question = `${KETTLE_QUESTION} ${run}`
  const longAnswer = `${'Everyone in a shared flat drinks tea. '.repeat(20)}${run}`
  await openNewIdea(page, run)
  await askQuestion(page, question)
  const questions = page.getByRole('list', {name: 'Questions', exact: true})

  await questions
    .getByRole('button', {name: `Answer: ${question}`, exact: true})
    .click()
  await questions
    .getByRole('textbox', {name: `Answer: ${question}`, exact: true})
    .fill(longAnswer)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()

  await expect(getMessage(page, 'Answer saved')).toBeVisible()
  await expect(questions.getByText(longAnswer, {exact: true})).toBeHidden()
  await questions.getByRole('button', {name: 'Show all', exact: true}).click()
  await expect(questions.getByText(longAnswer, {exact: true})).toBeVisible()
  await questions.getByRole('button', {name: 'Show less', exact: true}).click()
  await expect(questions.getByText(longAnswer, {exact: true})).toBeHidden()
})
