import type {Page} from '@playwright/test'
import {openRow} from './open-row.ts'

export async function addLink(
  page: Page,
  type: string,
  linkedTitle: string
): Promise<void> {
  const links = await openRow(page, 'Links')
  await links
    .getByRole('button', {name: 'Link another Idea', exact: true})
    .click()
  await links
    .getByRole('combobox', {name: 'This Idea …', exact: true})
    .selectOption({label: type})
  await links
    .getByRole('combobox', {name: 'Other Idea', exact: true})
    .selectOption({label: linkedTitle})
  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
}
