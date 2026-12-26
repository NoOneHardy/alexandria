import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {startNewProblem} from './start-new-problem.ts'

const captureUnfinished = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await fillCaptureForm(sheet, {
    title: 'Violin stand',
    coreStatement: 'It folds into its case'
  })
  await startNewProblem(page, 'zzz')
  await sheet
    .getByRole('button', {name: 'Back to the search', exact: true})
    .click()
  await sheet.getByRole('button', {name: 'Capture', exact: true}).click()
  await sheet
    .getByText('Continue or discard it before you capture.', {exact: true})
    .waitFor()
}

/** Capturing waits for a decision on the Problem someone went back from. */
export const captureUnfinishedProblemScreen: ComparedScreen = {
  name: 'capture-unfinished-problem',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await captureUnfinished(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: captureUnfinished,
  parts: [
    sheetHeadPart,
    {
      name: 'Line that says what is missing',
      app: '#capture-missing',
      prototype: '.sheet .left',
      alongside: 'Head of the sheet'
    },
    {
      name: 'Unfinished Problem',
      app: '.unfinished',
      prototype: '.keptrow',
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'What it is',
      app: '.unfinished .alx-option-hint',
      prototype: '.keptrow small',
      alongside: 'Unfinished Problem',
      leaveOut: ['width']
    },
    {
      name: 'Its Title',
      app: '.unfinished-text',
      prototype: '.keptrow b',
      below: 'What it is',
      leaveOut: ['width']
    },
    {
      name: 'Continue',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Continue', exact: true})
      ),
      alongside: 'Unfinished Problem'
    },
    {
      name: 'Discard',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Discard', exact: true})
      ),
      alongside: 'Unfinished Problem',
      after: 'Continue'
    },
    {
      name: 'Why capturing waits',
      app: '.unfinished [role=alert]',
      prototype: '.keptrow .hint',
      below: 'Continue'
    },
    {
      name: 'Label of the search',
      ...findOnBothSides((page) =>
        page.getByText('Which Problem does it address?', {exact: true})
      ),
      below: 'Unfinished Problem',
      leaveOut: ['width']
    }
  ]
}
