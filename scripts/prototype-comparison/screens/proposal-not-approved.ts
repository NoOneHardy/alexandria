import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const approve = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'proposes a new Core Statement'})
    .click()
  await page.getByRole('button', {name: 'Approve', exact: true}).click()
  await page.getByRole('button', {name: 'Try again', exact: true}).waitFor()
}

/** An approval that failed, said on its Proposal. */
export const proposalNotApprovedScreen: ComparedScreen = {
  name: 'proposal-not-approved',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: async (page) => {
    await page.route('**/api/proposals/*/approve', (route) =>
      route.fulfill({status: 500})
    )
    await approve(page)
  },
  prototypeAddress: '#/idea/pencil',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'The next change is not saved')
    await approve(page)
  },
  parts: [
    {
      name: 'What stays',
      below: 'window',
      app: 'alx-core-statement-proposal .unchanged',
      prototype: '.proposal > p.muted',
      leaveOut: ['width', 'space above']
    },
    ...buildTroubleParts('What stays', 'Try again'),
    {
      name: 'Approve',
      below: 'What failed',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Approve', exact: true})
      )
    }
  ]
}
