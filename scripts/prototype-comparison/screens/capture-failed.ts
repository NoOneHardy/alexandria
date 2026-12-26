import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {openCaptureInPrototypeState} from './open-capture-in-prototype-state.ts'
import {findSheet} from './find-sheet.ts'

const captureInVain = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await fillCaptureForm(sheet, {
    title: 'Violin stand',
    coreStatement: 'It folds into its case'
  })
  await sheet.getByRole('button', {name: 'Capture', exact: true}).click()
  await sheet.getByRole('button', {name: 'Try again', exact: true}).waitFor()
}

/** The Idea wasn't saved. */
export const captureFailedScreen: ComparedScreen = {
  name: 'capture-failed',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await page.route('**/api/ideas', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({status: 429, json: {}})
        : route.fallback()
    )
    await captureInVain(page)
  },
  prototypeAddress: '#/',
  preparePrototype: async (page) => {
    await openCaptureInPrototypeState(page, 'The next capture is not saved')
    await captureInVain(page)
  },
  parts: [
    {
      name: 'Foot of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer',
      below: 'window',
      // The text of the reason and the form above decide them.
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Reason',
      app: '.alx-sheet-actions [role=alert]',
      prototype: '.sheet .trouble',
      alongside: 'Foot of the sheet',
      leaveOut: ['height']
    },
    {
      name: 'Icon of the reason',
      app: '.alx-sheet-actions [role=alert] svg',
      prototype: '.sheet .trouble svg',
      alongside: 'Reason',
      leaveOut: ['distance from the top of the part beside it']
    },
    {
      name: 'Text of the reason',
      app: '.alx-sheet-actions [role=alert] p',
      prototype: '.sheet .trouble p',
      alongside: 'Reason',
      leaveOut: ['height']
    },
    {
      name: 'Try again',
      app: '.alx-sheet-actions [type=submit]',
      prototype: '.sheet footer .go',
      below: 'Reason'
    }
  ]
}
