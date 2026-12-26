import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const typeTakenTitle = async (page: Page, title: string): Promise<void> => {
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Statement', {exact: true}).focus()
  await page.getByRole('alert').waitFor()
}

/** Another Problem has the Title, which shows once the field is left. */
export const addProblemTitleTakenScreen: ComparedScreen = {
  name: 'add-problem-title-taken',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await openAddProblem(page)
    await typeTakenTitle(page, 'Bored on the train')
  },
  prototypeAddress: '#/add-problem',
  preparePrototype: async (page) => {
    await typeTakenTitle(page, 'Forgotten medicine')
  },
  parts: [
    sheetHeadPart,
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    {
      name: 'Line below the Title',
      app: 'alx-title-field .note .text',
      prototype: '#add-title-h .msg',
      below: 'Title'
    },
    {
      name: 'Look at it',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Look at it', exact: true})
      ),
      alongside: 'Line below the Title'
    },
    ...buildFieldParts('Statement', {below: 'Line below the Title'})
  ]
}
