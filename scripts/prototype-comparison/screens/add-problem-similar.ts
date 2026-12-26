import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {streetSignPart} from './street-sign-part.ts'
import {typeProblem} from './type-problem.ts'

const getRow = (page: Page) =>
  findSheet(page)
    .getByRole('region', {name: 'Similar Problems', exact: true})
    .getByRole('button')
    .first()

/** Both parts are there, and there are similar Problems. */
export const addProblemSimilarScreen: ComparedScreen = {
  name: 'add-problem-similar',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
    await typeProblem(page, 'Bored on a long train')
    await getRow(page).waitFor()
  },
  prototypeAddress: '#/add-problem',
  preparePrototype: async (page) => {
    await typeProblem(page, 'Forgotten medicine again')
    await getRow(page).waitFor()
  },
  parts: [
    sheetHeadPart,
    streetSignPart,
    {
      name: 'Line that says it is ready',
      app: '#add-problem-missing .alx-sheet-ready',
      prototype: '.sheet .left .ok',
      alongside: 'Head of the sheet'
    },
    {
      name: 'Statement',
      ...findOnBothSides((page) => page.getByLabel('Statement', {exact: true})),
      below: 'Head of the sheet'
    },
    {
      name: 'Heading of the similar Problems',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'Similar Problems', exact: true})
      ),
      below: 'Statement'
    },
    {
      name: 'Similar Problem',
      ...findOnBothSides(getRow),
      below: 'Heading of the similar Problems'
    },
    {
      name: 'Sign of a similar Problem',
      app: 'alx-similar-problems li:first-child .sign svg',
      prototype: '.kins li:first-child .kinsign svg',
      alongside: 'Similar Problem'
    },
    {
      name: 'Title of a similar Problem',
      app: 'alx-similar-problems li:first-child .alx-sheet-match-title',
      prototype: '.kins li:first-child b',
      alongside: 'Similar Problem',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Statement of a similar Problem',
      app: 'alx-similar-problems li:first-child .alx-sheet-match-about',
      prototype: '.kins li:first-child .cs1',
      below: 'Title of a similar Problem',
      leaveOut: ['width']
    },
    {
      name: 'Arrow of a similar Problem',
      app: 'alx-similar-problems li:first-child .alx-sheet-match > alx-icon svg',
      prototype: '.kins li:first-child .kin > svg',
      alongside: 'Similar Problem'
    }
  ]
}
