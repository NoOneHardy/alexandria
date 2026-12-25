import {expect, type Locator, type Page} from '@playwright/test'
import {getAccountButton} from './get-account-button.ts'

export async function openAccountMenu(page: Page): Promise<Locator> {
  await getAccountButton(page).click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  return menu
}
