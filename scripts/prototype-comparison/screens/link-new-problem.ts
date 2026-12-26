import type {Page} from '@playwright/test'
import {findSheet} from './find-sheet.ts'
import {startNewProblem} from './start-new-problem.ts'

/** Links a complete new Problem in the open capture form. */
export async function linkNewProblem(page: Page): Promise<void> {
  await startNewProblem(page, 'zzz')
  const sheet = findSheet(page)
  await sheet.getByLabel('Statement', {exact: true}).fill('It keeps happening.')
  await sheet.getByRole('button', {name: 'Add and link', exact: true}).click()
}
