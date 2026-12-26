import type {ComparedScreen} from '../compared-screen.ts'
import {getIdeaGroupMenu} from '../../../e2e/get-idea-group-menu.ts'
import {chooseIdeaGroup} from './choose-idea-group.ts'
import {choosePrototypeGroup} from './choose-prototype-group.ts'

const CHOSEN_GROUP = 'Explored'

/** The menu that holds the groups of Ideas on the phone. */
export const ideasGroupMenuScreen: ComparedScreen = {
  name: 'ideas-group-menu',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page, size) => {
    await chooseIdeaGroup(page, size, CHOSEN_GROUP)
    if (size === 'phone') await getIdeaGroupMenu(page).click()
  },
  prototypeAddress: '#/',
  preparePrototype: async (page, size) => {
    await choosePrototypeGroup(page, size, CHOSEN_GROUP)
    if (size === 'phone') await page.locator('.gmenu .btn').click()
  },
  parts: [
    {
      name: 'Menu of groups',
      app: '.group-menu',
      prototype: '.gmenu .btn',
      below: 'window',
      // The card with the next decision stands above it.
      leaveOut: ['space above'],
      onlyOn: 'phone'
    },
    {
      name: 'Opened menu',
      app: '.group-entries',
      prototype: '.gmenu .menu',
      alongside: 'Menu of groups',
      // It follows the number of entries, and "Needs you" is one of them.
      leaveOut: ['height'],
      onlyOn: 'phone'
    },
    {
      name: 'Entry "Needs you"',
      app: (page) => page.getByRole('menuitemradio', {name: 'Needs you'}),
      prototype: (page) =>
        page.locator('.gmenu .menu button').filter({hasText: 'Needs you'}),
      alongside: 'Opened menu',
      onlyOn: 'phone',
      leftToIssue: 503
    },
    {
      name: 'Entry above the chosen one',
      app: (page) => page.getByRole('menuitemradio', {name: 'Spark'}),
      prototype: (page) =>
        page.locator('.gmenu .menu button').filter({hasText: 'Spark'}),
      below: 'Entry "Needs you"',
      onlyOn: 'phone'
    },
    {
      name: 'Chosen entry',
      app: (page) => page.getByRole('menuitemradio', {name: CHOSEN_GROUP}),
      prototype: '.gmenu .menu [aria-current]',
      below: 'Entry above the chosen one',
      onlyOn: 'phone'
    },
    {
      name: 'Icon of the chosen entry',
      app: '.group-entries svg',
      prototype: '.gmenu .menu svg',
      alongside: 'Chosen entry',
      onlyOn: 'phone'
    },
    {
      name: 'Count of the chosen entry',
      app: (page) =>
        page
          .getByRole('menuitemradio', {name: CHOSEN_GROUP})
          .locator('.alx-group-count'),
      prototype: '.gmenu .menu [aria-current] .n',
      alongside: 'Chosen entry',
      onlyOn: 'phone'
    },
    {
      name: 'Other entry',
      app: (page) => page.getByRole('menuitemradio', {name: 'Shaped'}),
      prototype: (page) =>
        page.locator('.gmenu .menu button').filter({hasText: 'Shaped'}),
      below: 'Chosen entry',
      onlyOn: 'phone'
    }
  ]
}
