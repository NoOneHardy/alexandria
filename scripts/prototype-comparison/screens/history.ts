import type {Page} from '@playwright/test'
import {openHistory} from '../../../e2e/open-history.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const PARTS_ISSUE = 558
const getClose = (page: Page) =>
  page.getByRole('button', {name: 'Close History', exact: true})

/** The side panel with the History of an Idea. */
export const historyScreen: ComparedScreen = {
  name: 'history',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await (await openHistory(page)).waitFor()
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await page.locator('.hist').click()
  },
  parts: [
    {
      name: 'Side panel',
      app: (page) => page.getByRole('dialog'),
      prototype: 'dialog[open]',
      below: 'window'
    },
    {
      name: 'Head of the panel',
      alongside: 'Side panel',
      app: '.alx-side-panel-header',
      prototype: '.history[open] header'
    },
    {
      name: 'Title of the panel',
      alongside: 'Head of the panel',
      app: '.alx-side-panel-header h2',
      prototype: '.history[open] h2'
    },
    {
      name: 'Close',
      alongside: 'Head of the panel',
      ...findOnBothSides(getClose)
    },
    {
      name: 'Icon of Close',
      alongside: 'Close',
      ...findOnBothSides((page) => getClose(page).locator('svg'))
    },
    {
      name: 'First line of the panel',
      below: 'Head of the panel',
      app: '.log > p',
      prototype: '.history[open] .log > p small',
      leftToIssue: PARTS_ISSUE
    }
  ]
}
