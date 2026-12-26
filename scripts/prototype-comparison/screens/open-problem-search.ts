import type {Page} from '@playwright/test'
import {getAddMore} from '../../../e2e/get-add-more.ts'
import {getProblemSearch} from '../../../e2e/get-problem-search.ts'
import {findSheet} from './find-sheet.ts'

/** Searches for a Problem to link in the open capture form. */
export async function openProblemSearch(
  page: Page,
  text: string
): Promise<void> {
  const sheet = findSheet(page)
  await getAddMore(sheet).click()
  await sheet.getByRole('button', {name: 'Link a Problem', exact: true}).click()
  await getProblemSearch(sheet).fill(text)
}
