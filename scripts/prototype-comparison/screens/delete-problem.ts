import type {ComparedScreen} from '../compared-screen.ts'
import {confirmationParts} from './confirmation-parts.ts'

/** The confirmation that asks before a Problem without Ideas is deleted. */
export const deleteProblemScreen: ComparedScreen = {
  name: 'delete-problem',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prepareApp: async (page) => {
    await page
      .getByRole('button', {name: 'More for this Problem', exact: true})
      .click()
    await page.getByRole('menuitem', {name: 'Delete …', exact: true}).click()
    await page.getByRole('dialog').waitFor()
  },
  prototypeAddress: '#/problem/p28',
  preparePrototype: async (page) => {
    await page
      .getByRole('button', {name: 'More for this Problem', exact: true})
      .click()
    await page.getByRole('button', {name: 'Delete …', exact: true}).click()
  },
  parts: confirmationParts
}
