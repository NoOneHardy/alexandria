import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {answerWithoutCapturing} from './answer-without-capturing.ts'
import {buildMessageParts} from './build-message-parts.ts'

const NEW_IDEA = {
  title: 'Violin stand',
  coreStatement: 'It folds into its case'
}

/** The message that offers ways on, here after capturing. */
export const messageWithActionsScreen: ComparedScreen = {
  name: 'message-with-actions',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await answerWithoutCapturing(page, NEW_IDEA.title)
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
