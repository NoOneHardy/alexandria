import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const openMenu = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
}

/** What can be done with an Idea. */
export const ideaMenuScreen: ComparedScreen = {
  name: 'idea-menu',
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
        page.getByRole('button', {name: 'More for this Idea', exact: true})
      )
    },
    {
      name: 'Menu',
      below: 'Button',
      app: '.alx-menu',
      prototype: '.menu'
    },
    {
      name: 'First entry',
      alongside: 'Menu',
      app: '.alx-menu-entry',
      prototype: '.menu button'
    },
    {
      name: 'Rename',
      alongside: 'Menu',
      app: (page) => page.getByRole('menuitem', {name: 'Rename'}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: 'Rename'})
    },
    {
      name: 'Icon of Rename',
      alongside: 'Rename',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Rename'}).locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Rename'})
          .locator('svg')
    },
    {
      name: 'Rewrite the Core Statement',
      below: 'Rename',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Rewrite the Core Statement'}),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Rewrite the Core Statement'})
    },
    {
      name: 'Icon of Rewrite the Core Statement',
      alongside: 'Rewrite the Core Statement',
      app: (page) =>
        page
          .getByRole('menuitem', {name: 'Rewrite the Core Statement'})
          .locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Rewrite the Core Statement'})
          .locator('svg')
    },
    {
      name: 'Change the Idea Type',
      below: 'Rewrite the Core Statement',
      app: (page) => page.getByRole('menuitem', {name: 'Change the Idea Type'}),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Change the Idea Type'})
    },
    {
      name: 'Icon of Change the Idea Type',
      alongside: 'Change the Idea Type',
      app: (page) =>
        page
          .getByRole('menuitem', {name: 'Change the Idea Type'})
          .locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Change the Idea Type'})
          .locator('svg')
    },
    {
      name: 'Merge with other Ideas',
      below: 'Change the Idea Type',
      app: (page) => page.getByRole('menuitem', {name: 'Merge with'}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: 'Merge with'})
    },
    {
      name: 'Icon of Merge with other Ideas',
      alongside: 'Merge with other Ideas',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Merge with'}).locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Merge with'})
          .locator('svg')
    },
    {
      name: 'Delete …',
      below: 'Merge with other Ideas',
      app: (page) => page.getByRole('menuitem', {name: 'Delete …'}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: 'Delete …'})
    },
    {
      name: 'Icon of Delete …',
      alongside: 'Delete …',
      app: (page) =>
        page.getByRole('menuitem', {name: 'Delete …'}).locator('svg'),
      prototype: (page) =>
        page
          .locator('.menu')
          .getByRole('button', {name: 'Delete …'})
          .locator('svg')
    }
  ]
}
