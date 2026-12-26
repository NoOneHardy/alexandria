import type {Page} from '@playwright/test'
import {getAddAsNew} from '../../../e2e/get-add-as-new.ts'
import {findSheet} from './find-sheet.ts'
import {openProblemSearch} from './open-problem-search.ts'

/** Opens the fields of a new Problem in the open capture form. */
export async function startNewProblem(
  page: Page,
  title: string
): Promise<void> {
  await openProblemSearch(page, title)
  await getAddAsNew(findSheet(page), title).click()
}
