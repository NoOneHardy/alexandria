import type {Locator} from '@playwright/test'
import {getAddAsNew} from './get-add-as-new.ts'
import {getAddMore} from './get-add-more.ts'
import {getNewProblem} from './get-new-problem.ts'
import {getProblemSearch} from './get-problem-search.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'

/** Opens "Add more" in the capture form and links a new Problem there. */
export async function writeNewProblem(
  form: Locator,
  title: string
): Promise<void> {
  await getAddMore(form).click()
  await form.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  await getProblemSearch(form).fill(title)
  await getAddAsNew(form, title).click()
  const fields = getNewProblem(form)
  await fields.getByLabel('Statement', {exact: true}).fill(KETTLE_PROBLEM)
  await fields.getByRole('button', {name: 'Add and link', exact: true}).click()
}
