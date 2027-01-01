import {expect} from '@playwright/test'
import {test} from './test.ts'
import {getAccountButton} from './get-account-button.ts'
import {getLogOutEntry} from './get-log-out-entry.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {openAccountMenu} from './open-account-menu.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const PHONE = {width: 390, height: 844}

test('a person logs out with the keyboard alone', async ({page}) => {
  await logInAndOpenIdeas(page)
  const button = getAccountButton(page)
  await expect(button).toHaveAccessibleName('Account')
  await expect(button).toHaveAttribute('aria-expanded', 'false')

  await tabUntilFocused(page, button)
  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await expect(getLogOutEntry(page)).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL('/login?reason=logged-out')
})

test('on the phone the Account menu holds the screens, and a person opens, moves through and closes it with the keyboard', async ({
  page
}) => {
  await page.setViewportSize(PHONE)
  await logInAndOpenIdeas(page)
  const button = getAccountButton(page)
  await expect(button).toHaveAccessibleName('Other screens and account')
  await expect(
    page.getByRole('navigation', {name: 'Main', exact: true})
  ).toBeHidden()
  const menu = page.getByRole('menu')
  const getEntry = (name: string) =>
    menu.getByRole('menuitem', {name, exact: true})

  await tabUntilFocused(page, button)
  await page.keyboard.press('Space')
  await expect(getEntry('Ideas')).toBeFocused()
  await expect(getEntry('Ideas')).toHaveAttribute('aria-current', 'page')
  for (const name of ['Problems', 'Proposals', 'Village']) {
    await page.keyboard.press('ArrowDown')
    await expect(getEntry(name)).toBeFocused()
  }
  await page.keyboard.press('ArrowDown')
  await expect(getLogOutEntry(page)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(getEntry('Ideas')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(getLogOutEntry(page)).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(getEntry('Ideas')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(menu).toBeHidden()

  await button.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/problems')
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(getEntry('Problems')).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Space')
  await expect(page).toHaveURL('/ideas')
})

test('a press beside the Account menu closes it', async ({page}) => {
  await logInAndOpenIdeas(page)
  const menu = await openAccountMenu(page)

  // The empty edge of the page.
  await page.getByRole('main').click({position: {x: 5, y: 5}})

  await expect(menu).toBeHidden()
  await expect(page).toHaveURL('/ideas')
})
