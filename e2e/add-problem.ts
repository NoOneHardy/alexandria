import {expect, type Page} from '@playwright/test'
import {getMessage} from './get-message.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {openAddProblem} from './open-add-problem.ts'

export async function addProblem(
  page: Page,
  title: string,
  statement = KETTLE_PROBLEM
): Promise<void> {
  const form = await openAddProblem(page)
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Statement', {exact: true}).fill(statement)
  await form.getByRole('button', {name: 'Add Problem', exact: true}).click()
  await expect(getMessage(page, `“${title}” is added`)).toBeVisible()
}
