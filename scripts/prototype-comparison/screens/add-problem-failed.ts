import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'
import {showPrototypeState} from './show-prototype-state.ts'
import {typeProblem} from './type-problem.ts'

const addInVain = async (page: Page): Promise<void> => {
  await typeProblem(page, 'Violin stand slips')
  await findSheet(page)
    .getByRole('button', {name: 'Add Problem', exact: true})
    .click()
  await findSheet(page)
    .getByRole('button', {name: 'Try again', exact: true})
    .waitFor()
}

/** The Problem wasn't saved. */
export const addProblemFailedScreen: ComparedScreen = {
  name: 'add-problem-failed',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
    await page.route('**/api/problems', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({status: 429, json: {}})
        : route.fallback()
    )
    await addInVain(page)
  },
  prototypeAddress: '#/problems',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'The next change is not saved')
    await page.evaluate(() => {
      location.hash = '#/add-problem'
    })
    await addInVain(page)
  },
  parts: [
    {
      name: 'Foot of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer',
      below: 'window',
      // How many similar Problems stand above it depends on the example.
      leaveOut: ['space above']
    },
    {
      name: 'Reason',
      app: '.alx-sheet-actions [role=alert]',
      prototype: '.sheet .trouble',
      alongside: 'Foot of the sheet'
    },
    {
      name: 'Text of the reason',
      app: '.alx-sheet-actions [role=alert] p',
      prototype: '.sheet .trouble p',
      alongside: 'Reason'
    },
    {
      name: 'Try again',
      app: '.alx-sheet-actions [type=submit]',
      prototype: '.sheet footer .go',
      below: 'Reason'
    }
  ]
}
