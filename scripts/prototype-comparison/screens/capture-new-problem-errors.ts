import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'
import {newProblemParts} from './new-problem-parts.ts'
import {startNewProblem} from './start-new-problem.ts'

const keepIncomplete = async (page: Page, title: string): Promise<void> => {
  await startNewProblem(page, 'zzz')
  const sheet = findSheet(page)
  await sheet.locator('alx-new-problem input, .newprob input').fill(title)
  await sheet.getByRole('button', {name: 'Add and link', exact: true}).click()
  await sheet
    .getByText('Say in a sentence what the Problem is.', {exact: true})
    .waitFor()
}

/** "Add and link" was pressed with a taken Title and no statement. */
export const captureNewProblemErrorsScreen: ComparedScreen = {
  name: 'capture-new-problem-errors',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await keepIncomplete(page, 'Bored on the train')
  },
  prototypeAddress: '#/capture',
  preparePrototype: (page) => keepIncomplete(page, 'Forgotten medicine'),
  parts: [
    ...newProblemParts,
    {
      name: 'Line below the Title',
      app: 'alx-new-problem alx-title-field .note .text',
      prototype: '#np-title-h .msg',
      below: 'Title'
    },
    {
      name: 'Link that one',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Link that one', exact: true})
      ),
      alongside: 'Line below the Title'
    },
    {
      name: 'Error of the statement',
      app: 'alx-new-problem alx-field:has(> textarea) .note .text',
      prototype: '#np-core-h .msg',
      below: 'Statement'
    }
  ]
}
