import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/** Asks a Question on the shown Idea. */
export async function askQuestion(
  page: Page,
  text: string,
  {blocking = false}: {blocking?: boolean} = {}
): Promise<void> {
  const questions = await openRow(page, 'Questions')
  await questions
    .getByRole('button', {name: 'Ask a Question', exact: true})
    .click()
  await questions.getByLabel('New Question', {exact: true}).fill(text)
  if (blocking) {
    await questions
      .getByRole('checkbox', {
        name: 'Blocking: it must be answered before the Idea can be Shaped',
        exact: true
      })
      .check()
  }
  await questions
    .getByRole('button', {name: 'Add Question', exact: true})
    .click()
  await expect(
    questions
      .getByRole('list', {name: 'Questions', exact: true})
      .getByText(text, {exact: true})
  ).toBeVisible()
}
