import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const openMenu = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'Move back or shelve', exact: true})
    .click()
}

/** The stages an Idea can go back to, and Shelve. */
export const moveBackMenuScreen: ComparedScreen = {
  name: 'move-back-menu',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: openMenu,
  prototypeAddress: '#/idea/drip',
  preparePrototype: openMenu,
  parts: [
    {
      name: 'Button',
      below: 'window',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Move back or shelve', exact: true})
      )
    },
    {
      name: 'Menu',
      below: 'Button',
      app: '.alx-menu',
      prototype: '.menu'
    },
    {
      name: 'Move back to Spark',
      alongside: 'Menu',
      app: (page) => page.getByRole('menuitem', {name: 'Move back to Spark'}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: 'Move back to Spark'})
    },
    {
      name: 'Icon of Move back to Spark',
      alongside: 'Move back to Spark',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Move back to Spark'}).locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Move back to Spark'})
          .locator('svg')
    },
    {
      name: 'Shelve',
      below: 'Move back to Spark',
      app: (page) => page.getByRole('menuitem', {name: 'Shelve'}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: 'Shelve'})
    },
    {
      name: 'Icon of Shelve',
      alongside: 'Shelve',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Shelve'}).locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Shelve'})
          .locator('svg')
    },
    {
      name: 'Hint of Shelve',
      alongside: 'Shelve',
      app: '.alx-menu-hint',
      prototype: '.menu small'
    }
  ]
}
