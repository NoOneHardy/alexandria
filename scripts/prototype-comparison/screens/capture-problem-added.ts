import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {refusePosts} from '../../../e2e/refuse-posts.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'
import {linkNewProblem} from './link-new-problem.ts'
import {openCaptureInPrototypeState} from './open-capture-in-prototype-state.ts'

const captureInVain = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await fillCaptureForm(sheet, {
    title: 'Violin stand',
    coreStatement: 'It folds into its case'
  })
  await linkNewProblem(page)
  await sheet.getByRole('button', {name: 'Capture', exact: true}).click()
  await sheet.getByRole('button', {name: 'Try again', exact: true}).waitFor()
}

/** The new Problem is saved, but the Idea isn't. */
export const captureProblemAddedScreen: ComparedScreen = {
  name: 'capture-problem-added',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    // Every size and mode adds it, and the Problems are compared as well.
    await page.route('**/api/problems', async (route) => {
      const request = route.request()
      if (request.method() !== 'POST') {
        await route.fallback()
        return
      }
      const input = request.postDataJSON() as object
      await route.fulfill({
        status: 201,
        json: {id: 'violin', version: 1, ...input}
      })
    })
    await refusePosts(page, '**/api/ideas')
    await captureInVain(page)
  },
  prototypeAddress: '#/',
  preparePrototype: async (page) => {
    await openCaptureInPrototypeState(
      page,
      'A new Problem in the capture form is saved, but the Idea is not'
    )
    await captureInVain(page)
  },
  parts: [
    {
      name: 'Foot of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer',
      below: 'window',
      // The form above decides it.
      leaveOut: ['space above']
    },
    {
      name: 'Reason',
      app: '.alx-sheet-actions [role=alert]',
      prototype: '.sheet .trouble',
      alongside: 'Foot of the sheet'
    },
    {
      name: 'Icon of the reason',
      app: '.alx-sheet-actions [role=alert] svg',
      prototype: '.sheet .trouble svg',
      alongside: 'Reason'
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
