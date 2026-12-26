import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {streetSignPart} from './street-sign-part.ts'

const getButton = (name: string) => (page: Page) =>
  findSheet(page).getByRole('button', {name, exact: true})

/** The empty form for a new Problem. */
export const addProblemScreen: ComparedScreen = {
  name: 'add-problem',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
  },
  prototypeAddress: '#/add-problem',
  parts: [
    {
      name: 'Sheet',
      app: findSheet,
      prototype: '.sheet[open]',
      below: 'window',
      // The drawing in its head sets where the first text stands.
      leaveOut: ['space inside left', 'space inside top']
    },
    sheetHeadPart,
    streetSignPart,
    {
      name: 'Title of the sheet',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'Add a Problem', exact: true})
      ),
      alongside: 'Head of the sheet'
    },
    {
      name: 'Line that says what is missing',
      app: '#add-problem-missing',
      prototype: '.sheet .left',
      below: 'Title of the sheet'
    },
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    ...buildFieldParts('Statement', {below: 'Title'}),
    {
      name: 'Foot of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer',
      below: 'Statement'
    },
    {
      name: 'Cancel',
      ...findOnBothSides(getButton('Cancel')),
      alongside: 'Foot of the sheet'
    },
    {
      name: 'Add Problem',
      ...findOnBothSides(getButton('Add Problem')),
      alongside: 'Foot of the sheet',
      after: 'Cancel'
    }
  ]
}
