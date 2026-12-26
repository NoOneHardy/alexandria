import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const submitEmpty = async (page: Page): Promise<void> => {
  await findSheet(page)
    .getByRole('button', {name: 'Add Problem', exact: true})
    .click()
  await page.getByText('Give the Problem a Title.', {exact: true}).waitFor()
}

/** "Add Problem" was pressed with both fields empty. */
export const addProblemFieldErrorsScreen: ComparedScreen = {
  name: 'add-problem-field-errors',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
    await submitEmpty(page)
  },
  prototypeAddress: '#/add-problem',
  preparePrototype: submitEmpty,
  parts: [
    sheetHeadPart,
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    {
      name: 'Error of the Title',
      app: 'alx-title-field .note .text',
      prototype: '#add-title-h .msg',
      below: 'Title'
    },
    ...buildFieldParts('Statement', {below: 'Error of the Title'}),
    {
      name: 'Error of the statement',
      app: 'alx-field:has(textarea) .note .text',
      prototype: '#add-core-h .msg',
      below: 'Statement'
    }
  ]
}
