import type {ComparedScreen} from '../compared-screen.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {confirmationParts} from './confirmation-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const {prepareApp, preparePrototype} = openProblemMenuEntry('Delete …')

/** Deleting a Problem failed, and the dialog stays open. */
export const deleteProblemFailedScreen: ComparedScreen = {
  name: 'delete-problem-failed',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page, size) => {
    await prepareApp(page, size)
    await page.route('**/api/problems/*', (route) => route.abort())
    await page
      .getByRole('button', {name: 'Delete for good', exact: true})
      .click()
    await page.getByRole('dialog').getByRole('alert').waitFor()
  },
  prototypeAddress: '#/problem/p28',
  preparePrototype: async (page, size) => {
    await showPrototypeState(page, 'The next change is not saved')
    await preparePrototype(page, size)
    await page
      .getByRole('button', {name: 'Delete for good', exact: true})
      .click()
  },
  parts: [
    ...confirmationParts.filter(({name}) =>
      ['Dialog', 'Title of the dialog'].includes(name)
    ),
    {
      name: 'Text of the dialog',
      below: 'Title of the dialog',
      app: '.alx-dialog p',
      prototype: 'dialog[open] p'
    },
    ...buildTroubleParts('Text of the dialog', 'Try again'),
    {
      name: 'Cancel',
      below: 'What failed',
      app: '.alx-dialog-actions button:first-child',
      prototype: 'dialog[open] > .acts button:first-child'
    }
  ]
}
