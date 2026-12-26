import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const openMenu = (page: Page): Promise<void> =>
  page.getByRole('button', {name: 'More for this Problem', exact: true}).click()

const buildEntryParts = (text: string, below: string): ComparedPart[] => [
  {
    name: `Entry ${text}`,
    app: (page) => page.getByRole('menuitem', {name: text, exact: true}),
    prototype: (page) => page.locator('.menu button').filter({hasText: text}),
    below
  },
  {
    name: `Icon of ${text}`,
    app: (page) =>
      page.getByRole('menuitem', {name: text, exact: true}).locator('svg'),
    prototype: (page) =>
      page.locator('.menu button').filter({hasText: text}).locator('svg'),
    alongside: `Entry ${text}`
  }
]

/** The menu of an opened Problem. */
export const problemMenuScreen: ComparedScreen = {
  name: 'problem-menu',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: openMenu,
  prototypeAddress: '#/problem/p20',
  preparePrototype: openMenu,
  parts: [
    {
      name: 'More',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'More for this Problem', exact: true})
      ),
      below: 'window'
    },
    {
      name: 'Menu',
      app: (page) => page.getByRole('menu'),
      prototype: '.menu',
      below: 'More'
    },
    ...buildEntryParts('Rename', 'More'),
    ...buildEntryParts('Rewrite the statement', 'Entry Rename'),
    {
      name: 'Line above Delete …',
      app: '.alx-menu hr',
      prototype: '.menu hr',
      below: 'Entry Rewrite the statement'
    },
    ...buildEntryParts('Delete …', 'Line above Delete …')
  ]
}
