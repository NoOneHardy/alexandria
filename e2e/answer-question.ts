import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/** Answers a Question of the shown Idea that has no answer yet. */
export async function answerQuestion(
  page: Page,
  question: string,
  answer: string
): Promise<void> {
  const questions = await openRow(page, 'Questions')
  await questions
    .getByRole('button', {name: `Answer: ${question}`, exact: true})
    .click()
  await questions
    .getByRole('textbox', {name: `Answer: ${question}`, exact: true})
    .fill(answer)
  await questions
    .getByRole('button', {name: 'Save answer', exact: true})
    .click()
  await expect(questions.getByText(answer, {exact: true})).toBeVisible()
}
