import type {Page} from '@playwright/test'

export async function addLink(
  page: Page,
  type: string,
  linkedTitle: string
): Promise<void> {
  await page.getByRole('combobox', {name: 'Link type', exact: true}).click()
  await page.getByRole('option', {name: type, exact: true}).click()
  await page.getByRole('combobox', {name: 'Idea to link', exact: true}).click()
  await page.getByRole('option', {name: linkedTitle, exact: true}).click()
  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
}
