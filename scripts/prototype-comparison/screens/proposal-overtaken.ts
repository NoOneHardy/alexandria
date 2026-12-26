import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {showPrototypeState} from './show-prototype-state.ts'

// With a version of their own, which the message then offers to keep.
const approveEdited = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'proposes a new Core Statement'})
    .click()
  await page.getByRole('button', {name: 'Edit first', exact: true}).click()
  await page
    .getByRole('textbox', {name: 'Core Statement', exact: true})
    .fill('A kettle that listens')
  await page
    .getByRole('button', {name: 'Approve this version', exact: true})
    .click()
  await page
    .getByRole('button', {name: 'Use it as the Core Statement', exact: true})
    .waitFor()
}

/** A Proposal that another change overtook while the person edited it. */
export const proposalOvertakenScreen: ComparedScreen = {
  name: 'proposal-overtaken',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: async (page) => {
    await page.route('**/api/proposals/*/approve', async (route) => {
      await page.route('**/api/ideas/*/proposals', (proposals) =>
        proposals.fulfill({json: []})
      )
      await route.fulfill({
        status: 409,
        json: {type: 'about:blank', title: 'Proposal stale', status: 409}
      })
    })
    await approveEdited(page)
  },
  prototypeAddress: '#/idea/pencil',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'The Proposal was overtaken')
    await approveEdited(page)
  },
  parts: [
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height']
    },
    {
      name: 'What failed',
      below: 'Core Statement',
      app: '.alx-failure',
      prototype: '.trouble'
    },
    {
      name: 'Text of what failed',
      alongside: 'What failed',
      app: '.alx-failure p',
      prototype: '.trouble p'
    },
    {
      name: 'What the person wrote',
      below: 'Text of what failed',
      app: '.alx-failure blockquote',
      prototype: '.trouble blockquote'
    },
    {
      name: 'Use it as the Core Statement',
      below: 'What the person wrote',
      ...findOnBothSides((page) =>
        page.getByRole('button', {
          name: 'Use it as the Core Statement',
          exact: true
        })
      )
    },
    {
      name: 'Discard',
      alongside: 'Use it as the Core Statement',
      after: 'Use it as the Core Statement',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Discard', exact: true})
      )
    },
    {
      name: 'What went along',
      below: 'What failed',
      ...findOnBothSides('main h2:text-is("What went along")')
    }
  ]
}
