import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const getSheet = (page: Page) =>
  page.getByRole('dialog', {name: 'Capture an Idea', exact: true})

/** The sheet of a short task, here for capturing. */
export const captureSheetScreen: ComparedScreen = {
  name: 'capture-sheet',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
  },
  prototypeAddress: '#/capture',
  parts: [
    {
      name: 'Sheet',
      app: getSheet,
      prototype: '.sheet[open]',
      below: 'window',
      // What the form holds sets how high it is on the desktop, and the drawing
      // in its head where the first text stands.
      leaveOut: ['height', 'space inside left', 'space inside top']
    },
    {
      name: 'Head of the sheet',
      alongside: 'Sheet',
      app: '.alx-sheet-header',
      prototype: '.sheet header'
    },
    {
      name: 'Title of the sheet',
      alongside: 'Head of the sheet',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'Capture an Idea', exact: true})
      )
    },
    {
      name: 'Content of the sheet',
      below: 'Head of the sheet',
      app: '.alx-sheet-body',
      prototype: '.sheet .body',
      // Its padding shows in the first field, whose label floats in the app.
      leaveOut: ['height', 'space inside left', 'space inside top']
    },
    {
      name: 'First field',
      alongside: 'Content of the sheet',
      app: '.alx-sheet-body > :first-child',
      prototype: '.sheet .fld',
      leaveOut: ['height', 'space inside left', 'space inside top']
    },
    {
      name: 'Foot of the sheet',
      below: 'Content of the sheet',
      app: '.alx-sheet-actions',
      prototype: '.sheet footer'
    },
    {
      name: 'Cancel',
      alongside: 'Foot of the sheet',
      app: (page) =>
        getSheet(page).getByRole('button', {name: 'Cancel', exact: true}),
      prototype: '.sheet footer .cancel'
    },
    {
      name: 'Main action',
      alongside: 'Foot of the sheet',
      after: 'Cancel',
      app: '.alx-sheet-actions [type=submit]',
      prototype: '.sheet footer .go'
    },
    {
      name: 'Line that says what is missing',
      below: 'Title of the sheet',
      app: '#capture-missing',
      prototype: '.sheet .left'
    },
    {
      name: 'Bricks',
      alongside: 'Head of the sheet',
      app: '.alx-sheet-header alx-spark-bricks svg',
      prototype: '.bricks > svg'
    },
    {
      name: 'Add more',
      below: 'Hint of the Idea Type',
      app: '.more',
      prototype: '.morebtn'
    },
    {
      name: 'Hint of the Idea Type',
      below: 'First Idea Type',
      app: '#capture-idea-type-hint',
      prototype: '#cap-type-h'
    },
    {
      name: 'First Idea Type',
      below: 'Head of the sheet',
      app: '.choices .alx-choice:nth-child(1)',
      prototype: '.types .chip:nth-child(1)'
    }
  ]
}
