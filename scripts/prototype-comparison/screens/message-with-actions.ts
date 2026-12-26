import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildMessageParts} from './build-message-parts.ts'

const NEW_IDEA = {
  title: 'Violin stand',
  coreStatement: 'It folds into its case'
}

// Every size and mode captures, and the list of Ideas is compared as well, so
// the answer is an Idea that is there already.
const answerWithoutCapturing = async (page: Page): Promise<void> => {
  const response = await page.request.get('/api/ideas')
  const [idea] = (await response.json()) as object[]
  await page.route('**/api/ideas', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    await route.fulfill({status: 201, json: {...idea, title: NEW_IDEA.title}})
  })
}

/** The message that offers ways on, here after capturing. */
export const messageWithActionsScreen: ComparedScreen = {
  name: 'message-with-actions',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await answerWithoutCapturing(page)
    const form = await openCapture(page)
    await fillCaptureForm(form, NEW_IDEA)
    await form.getByRole('button', {name: 'Capture', exact: true}).click()
    await page
      .getByRole('button', {name: 'Capture another', exact: true})
      .waitFor()
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await page.locator('#cap-title').fill(NEW_IDEA.title)
    await page
      .getByLabel('Core Statement', {exact: true})
      .fill(NEW_IDEA.coreStatement)
    await page.locator('.sheet .chip').first().click()
    await page.locator('.sheet .go').click()
    await page
      .getByRole('button', {name: 'Capture another', exact: true})
      .waitFor()
  },
  parts: buildMessageParts([
    {
      name: 'First action',
      alongside: 'Message',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Open the Idea', exact: true})
      ),
      leaveOut: ['distance from the left']
    },
    {
      name: 'Second action',
      alongside: 'Message',
      after: 'First action',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Capture another', exact: true})
      )
    }
  ])
}
