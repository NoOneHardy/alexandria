import {startDeletingShownIdea} from '../../../e2e/start-deleting-shown-idea.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {confirmationParts} from './confirmation-parts.ts'

/** The confirmation that asks before an Idea is deleted. */
export const deleteIdeaScreen: ComparedScreen = {
  name: 'delete-idea',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    await (await startDeletingShownIdea(page)).waitFor()
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await page
      .getByRole('button', {name: 'More for this Idea', exact: true})
      .click()
    await page.getByRole('button', {name: 'Delete …', exact: true}).click()
  },
  parts: confirmationParts
}
