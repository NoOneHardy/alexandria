import type {Page} from '@playwright/test'

export async function openVillage(page: Page): Promise<void> {
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()
}
