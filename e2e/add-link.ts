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
  await page.getByRole('combobox', {name: 'Link type', exact: true}).click()
  await page.getByRole('option', {name: type, exact: true}).click()
  await page.getByRole('combobox', {name: 'Idea to link', exact: true}).click()
  await page.getByRole('option', {name: linkedTitle, exact: true}).click()
  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
}
