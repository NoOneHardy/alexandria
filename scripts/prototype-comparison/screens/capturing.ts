import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {openCaptureInPrototypeState} from './open-capture-in-prototype-state.ts'
import {findSheet} from './find-sheet.ts'

const startCapturing = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await fillCaptureForm(sheet, {title: 'Violin', coreStatement: 'x'})
  await sheet.getByRole('button', {name: 'Capture', exact: true}).click()
  await sheet.getByRole('button', {name: 'Capturing …', exact: true}).waitFor()
}

/** The Idea is being saved, which takes long. */
export const capturingScreen: ComparedScreen = {
  name: 'capturing',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await page.route('**/api/ideas', () => undefined)
    await startCapturing(page)
  },
  prototypeAddress: '#/',
  preparePrototype: async (page) => {
    // Its answer comes after a while, which must not end the state.
    await page.clock.install()
    await openCaptureInPrototypeState(page, 'The next capture takes long')
    await page.clock.runFor(1000)
    await startCapturing(page)
  },
  parts: [
    {
      name: 'Foot of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer',
      below: 'window'
    },
    {
      name: 'Close',
      app: '.alx-sheet-actions .alx-actions > :first-child',
      prototype: '.sheet footer .cancel',
      alongside: 'Foot of the sheet'
    },
    {
      name: 'Capturing',
      app: '.alx-sheet-actions [type=submit]',
      prototype: '.sheet footer .go',
      alongside: 'Foot of the sheet'
    }
  ]
}
