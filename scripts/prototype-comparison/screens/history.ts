import type {Page} from '@playwright/test'
import {openHistory} from '../../../e2e/open-history.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const getClose = (page: Page) =>
  page.getByRole('button', {name: 'Close History', exact: true})

// The first change that says more than its line, and an answer.
const openChange = async (page: Page): Promise<void> => {
  await page.locator('.log summary').first().click()
  await page
    .locator('.log summary')
    .filter({hasText: 'Answered a Question'})
    .click()
}

/** The side panel with the History of an Idea, and two changes opened. */
export const historyScreen: ComparedScreen = {
  name: 'history',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: async (page) => {
    await (await openHistory(page)).waitFor()
    await openChange(page)
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await page.locator('.hist').click()
    await openChange(page)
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
      ...findOnBothSides('.log > p small')
    },
    {
      name: 'Everyone',
      below: 'First line of the panel',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Everyone', exact: true})
      )
    },
    {
      name: 'You',
      alongside: 'Everyone',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'You', exact: true})
      )
    },
    {
      name: 'Day',
      below: 'Everyone',
      ...findOnBothSides('.log h3'),
      leaveOut: ['width']
    },
    {
      name: 'Opened change',
      below: 'window',
      ...findOnBothSides('.log summary'),
      leaveOut: ['space above']
    },
    {
      name: 'By whom',
      alongside: 'Opened change',
      ...findOnBothSides('.log summary small'),
      leaveOut: ['width', 'distance from the left']
    },
    {
      name: 'What it says',
      below: 'Opened change',
      ...findOnBothSides('.log details p'),
      leaveOut: ['height']
    },
    {
      name: 'Question of the answer',
      below: 'window',
      ...findOnBothSides(
        '.log details:has-text("Answered a Question") p >> nth=0'
      ),
      leaveOut: ['space above', 'height']
    },
    {
      name: 'Answer',
      below: 'Question of the answer',
      ...findOnBothSides(
        '.log details:has-text("Answered a Question") p >> nth=1'
      ),
      leaveOut: ['height']
    },
    {
      name: 'By whom, on a line that may wrap',
      below: 'window',
      app: '.log .unopenable:has-text("Linked the Problem") small',
      prototype: '.log .ln1:has-text("Linked the Problem") small',
      leaveOut: ['space above']
    },
    {
      name: 'Change without more to say',
      below: 'window',
      app: '.log .unopenable',
      prototype: '.log .ln1',
      leaveOut: ['space above', 'height']
    }
  ]
}
