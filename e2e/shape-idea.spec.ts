import {expect, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'
import {getScaleChoice} from './get-scale-choice.ts'
import {getMessage} from './get-message.ts'

test('a person sets a Scale, answers a Blocking Question and moves an Explored Idea to Shaped', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  const question = `${KETTLE_QUESTION} ${run}`
  await logInAndCaptureExploredIdea(page, {title, idea, problem})
  await page.getByLabel('New Question', {exact: true}).fill(question)
  await page
    .getByRole('checkbox', {
      name: 'Blocking: it must be answered before the Idea can be Shaped',
      exact: true
    })
    .check()
  await page.getByRole('button', {name: 'Add Question', exact: true}).click()

  const missing = page
    .getByRole('list', {name: 'Needed for Shaped', exact: true})
    .getByRole('listitem')
  await expect(missing).toHaveText([
    'A Problem is linked',
    'Choose the Scale',
    'Answer the Blocking Question'
  ])
  await expect(
    page.getByRole('img', {name: 'Software, Explored', exact: true})
  ).toBeVisible()

  await page
    .getByRole('button', {name: 'Choose the Scale', exact: true})
    .click()
  const small = getScaleChoice(page, 'Small')
  await expect(small).toBeFocused()
  await small.check()
  await expect(small).toBeChecked()
  const message = getMessage(page, 'Scale is now Small')
  await expect(message).toBeVisible()
  await expect(
    message.getByRole('button', {name: 'Undo', exact: true})
  ).toHaveCount(0)
  await expect(missing).toHaveText([
    'A Problem is linked',
    'The Scale is set',
    'Answer the Blocking Question'
  ])

  await page
    .getByRole('button', {name: 'Answer the Blocking Question', exact: true})
    .click()
  await expect(page.getByLabel('Answer', {exact: true})).toBeFocused()
  await page.getByLabel('Answer', {exact: true}).fill(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()

  await chooseMoveBackOrShelve(page, 'Move back to Explored')
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
})
