import type {Page} from '@playwright/test'
import {openAccountMenu} from './open-account-menu.ts'
import type {ScreenName} from './screen-name.ts'

const PHONE_WIDTH = 760

/** Opens a screen from the header, on the phone from the Account menu. */
export async function openScreen(page: Page, name: ScreenName): Promise<void> {
  const {width} = page.viewportSize() ?? {width: Infinity}
  if (width <= PHONE_WIDTH) {
    const menu = await openAccountMenu(page)
    await menu.getByRole('menuitem', {name, exact: true}).click()
    return
  }
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name, exact: true})
    .click()
}
