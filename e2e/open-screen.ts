import {expect, type Page} from '@playwright/test'
import {openAccountMenu} from './open-account-menu.ts'
import type {ScreenName} from './screen-name.ts'

const PHONE_WIDTH = 760

/**
 * Opens a screen from the header, on the phone from the Account menu, and waits
 * until it is there: a press on the next link would otherwise call the
 * navigation off.
 */
export async function openScreen(page: Page, name: ScreenName): Promise<void> {
  const {width} = page.viewportSize() ?? {width: Infinity}
  const link =
    width <= PHONE_WIDTH
      ? (await openAccountMenu(page)).getByRole('menuitem', {name, exact: true})
      : page
          .getByRole('navigation', {name: 'Main', exact: true})
          .getByRole('link', {name, exact: true})
  await link.click()
  await expect(page).toHaveURL(
    ({pathname}) => pathname === `/${name.toLowerCase()}`
  )
}
