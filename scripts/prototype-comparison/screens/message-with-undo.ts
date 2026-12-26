import {chooseForIdea} from '../../../e2e/choose-for-idea.ts'
import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildMessageParts} from './build-message-parts.ts'

// Discarding a text changes nothing that other screens show.
const discardText = async (page: Page): Promise<void> => {
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill('Kettle')
  await page.getByRole('button', {name: 'Cancel', exact: true}).click()
  await page.getByRole('button', {name: 'Undo', exact: true}).waitFor()
}

/** The message that offers to take a change back. */
export const messageWithUndoScreen: ComparedScreen = {
  name: 'message-with-undo',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await chooseForIdea(page, 'Rename')
    await discardText(page)
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await page
      .getByRole('button', {name: 'More for this Idea', exact: true})
      .click()
    await page.getByRole('button', {name: 'Rename', exact: true}).click()
    await discardText(page)
  },
  parts: buildMessageParts([
    {
      name: 'Undo',
      alongside: 'Message',
      after: 'Text of the message',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Undo', exact: true})
      )
    },
    {
      name: 'Key for Undo',
      alongside: 'Message',
      after: 'Undo',
      app: 'alx-message kbd',
      prototype: '.toast kbd',
      onlyOn: 'desktop'
    }
  ])
}
