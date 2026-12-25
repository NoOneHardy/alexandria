import type {Page} from '@playwright/test'
import {getAccountButton} from '../../../e2e/get-account-button.ts'
import {openAccountMenu} from '../../../e2e/open-account-menu.ts'
import type {ScreenName} from '../../../e2e/screen-name.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'

const getPrototypeEntry = (page: Page, text: string) =>
  page.locator('.top .menu button').filter({hasText: text})

const buildScreenEntry = (name: ScreenName): ComparedPart => ({
  name: `Entry ${name}`,
  app: (page) => page.getByRole('menuitem', {name, exact: true}),
  prototype: (page) => getPrototypeEntry(page, name),
  alongside: 'Menu',
  // The name of the Account sets how wide the menu is.
  leaveOut: ['width', 'distance from the left'],
  onlyOn: 'phone'
})

/** The menu of the Account, which holds the screens as well on the phone. */
export const accountMenuScreen: ComparedScreen = {
  name: 'account-menu',
  // The only prototype whose menu holds every screen, and the one that counts.
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAccountMenu(page)
  },
  prototypeAddress: '#/problems',
  preparePrototype: async (page) => {
    await getAccountButton(page).click()
  },
  parts: [
    {
      name: 'Account',
      app: getAccountButton,
      prototype: getAccountButton,
      below: 'window'
    },
    {
      name: 'Menu',
      app: (page) => page.getByRole('menu'),
      prototype: '.top .menu',
      below: 'Account',
      leaveOut: ['width', 'distance from the left']
    },
    buildScreenEntry('Ideas'),
    buildScreenEntry('Problems'),
    buildScreenEntry('Proposals'),
    buildScreenEntry('Village'),
    {
      name: 'Entry Log out',
      app: (page) => page.getByRole('menuitem').last(),
      prototype: (page) => getPrototypeEntry(page, 'Log out'),
      alongside: 'Menu',
      leaveOut: ['width', 'distance from the left']
    },
    {
      name: 'Name of the Account',
      app: '.alx-menu-hint',
      prototype: '.top .menu small',
      alongside: 'Entry Log out',
      leaveOut: ['width', 'distance from the left']
    }
  ]
}
