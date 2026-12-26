import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {getLinkTypeButton} from '../../../e2e/get-link-type-button.ts'
import {findSheet} from './find-sheet.ts'
import {getRelatedRows} from './get-related-rows.ts'

/** Fills the required parts and links the first of the related Ideas. */
export async function linkFirstRelatedIdea(
  page: Page,
  title: string
): Promise<void> {
  const sheet = findSheet(page).first()
  await fillCaptureForm(sheet, {title, coreStatement: 'x'})
  const row = getRelatedRows(page).first()
  await row.click()
  await getLinkTypeButton(page.getByRole('dialog').last(), 'Builds On').click()
  await row.getByText('Builds On', {exact: true}).waitFor()
  await page
    .getByRole('button', {name: 'Back to your Idea', exact: true})
    .waitFor({state: 'hidden'})
}
