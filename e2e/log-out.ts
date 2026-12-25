import type {Page} from '@playwright/test'
import {getLogOutEntry} from './get-log-out-entry.ts'
import {openAccountMenu} from './open-account-menu.ts'

export async function logOut(page: Page): Promise<void> {
  await openAccountMenu(page)
  await getLogOutEntry(page).click()
}
