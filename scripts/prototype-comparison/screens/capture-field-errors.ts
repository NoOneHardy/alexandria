import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {findSheet} from './find-sheet.ts'

const fillWrongly = async (page: Page): Promise<void> => {
  await page.getByLabel('Title', {exact: true}).fill('x'.repeat(61))
  await page.getByLabel('Core Statement', {exact: true}).fill('x'.repeat(377))
  await findSheet(page)
    .getByRole('button', {name: 'Capture', exact: true})
    .click()
  await page.getByText('Choose an Idea Type.', {exact: true}).waitFor()
}

const findError = (field: string, hint: string) => ({
  app: `${field} .note .text`,
  prototype: `${hint} .msg`
})

const findText = (text: string): Pick<ComparedPart, 'app' | 'prototype'> =>
  findOnBothSides((page) => page.getByText(text, {exact: true}))

/** A Title that is too long, and a Core Statement close to its limit. */
export const captureFieldErrorsScreen: ComparedScreen = {
  name: 'capture-field-errors',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await fillWrongly(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: fillWrongly,
  parts: [
    sheetHeadPart,
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    {
      name: 'Error of the Title',
      ...findError('alx-title-field', '#cap-title-h'),
      below: 'Title'
    },
    {
      name: 'Count of a Title that is too long',
      ...findText('61 / 60'),
      below: 'Title'
    },
    ...buildFieldParts('Core Statement', {below: 'Error of the Title'}),
    {
      name: 'Count of the Core Statement',
      ...findText('377 / 500'),
      below: 'Core Statement'
    },
    {
      name: 'First Idea Type',
      app: '.choices .alx-choice:nth-child(1)',
      prototype: '.types .chip:nth-child(1)',
      below: 'Core Statement'
    },
    {
      name: 'Error of the Idea Type',
      app: '#capture-idea-type-hint p',
      prototype: '#cap-type-h',
      below: 'First Idea Type'
    }
  ]
}
