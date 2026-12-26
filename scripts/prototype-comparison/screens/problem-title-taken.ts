import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'

const {prepareApp, preparePrototype} = openProblemMenuEntry('Rename')

const saveTitle = async (page: Page, title: string): Promise<void> => {
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(title)
  await page
    .locator('form')
    .getByRole('button', {name: 'Rename', exact: true})
    .click()
  await page.getByRole('link', {name: 'Open it', exact: true}).waitFor()
}

/** The Title that is typed belongs to another Problem. */
export const problemTitleTakenScreen: ComparedScreen = {
  name: 'problem-title-taken',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prepareApp: async (page, size) => {
    await prepareApp(page, size)
    await saveTitle(page, 'Bored on the train')
  },
  prototypeAddress: '#/problem/p20',
  preparePrototype: async (page, size) => {
    await preparePrototype(page, size)
    await saveTitle(page, 'Bored on the train')
  },
  parts: [
    {
      name: 'Field',
      below: 'window',
      ...findOnBothSides('main form input')
    },
    {
      name: 'Reason',
      below: 'Field',
      app: 'main form .note .text',
      prototype: 'main form .hint',
      leaveOut: ['width']
    },
    {
      name: 'Way to the other Problem',
      below: 'Field',
      ...findOnBothSides((page) =>
        page.getByRole('link', {name: 'Open it', exact: true})
      )
    }
  ]
}
