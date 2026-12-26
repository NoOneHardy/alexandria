import type {Locator, Page} from '@playwright/test'
import {findSheet} from './find-sheet.ts'

/** The rows of the related Ideas in the capture form. */
export function getRelatedRows(page: Page): Locator {
  return findSheet(page)
    .first()
    .getByRole('region', {name: 'Related Ideas', exact: true})
    .getByRole('button')
}
