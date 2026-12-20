import {expect, type Page} from '@playwright/test'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'

// A Ready Idea with something in every panel: an answered Blocking Question,
// an open one and a Refuted Assumption with its note.
export async function logInAndCaptureRichIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureReadyIdea>[1]
): Promise<void> {
  await logInAndCaptureReadyIdea(page, idea)
  const questions = page.getByRole('list', {name: 'Questions', exact: true})
  const newQuestion = page.getByRole('textbox', {
    name: 'New Question',
    exact: true
  })
  const addQuestion = page.getByRole('button', {
    name: 'Add Question',
    exact: true
  })
  await newQuestion.fill(KETTLE_QUESTION)
  await page
    .getByRole('checkbox', {
      name: 'Blocking: it must be answered before the Idea can be Shaped',
      exact: true
    })
    .check()
  await addQuestion.click()
  await page
    .getByRole('button', {name: `Answer ${KETTLE_QUESTION}`, exact: true})
    .click()
  await page.getByLabel('Answer', {exact: true}).fill(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(
    questions.getByText(`Answer: ${KETTLE_ANSWER}`, {exact: true})
  ).toBeVisible()
  await newQuestion.fill(LONG_KETTLE_QUESTION)
  await addQuestion.click()
  await expect(
    questions.getByText(LONG_KETTLE_QUESTION, {exact: true})
  ).toBeVisible()

  await page
    .getByRole('textbox', {name: 'New Assumption', exact: true})
    .fill(KETTLE_ASSUMPTION)
  await page.getByRole('button', {name: 'Add Assumption', exact: true}).click()
  await page
    .getByRole('button', {name: `Mark ${KETTLE_ASSUMPTION}`, exact: true})
    .click()
  await page.getByRole('radio', {name: 'Refuted', exact: true}).check()
  await page.getByLabel('Note', {exact: true}).fill(KETTLE_REFUTING_NOTE)
  await page.getByRole('button', {name: 'Save state', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Assumptions', exact: true})
      .getByText('State: Refuted', {exact: true})
  ).toBeVisible()
}
