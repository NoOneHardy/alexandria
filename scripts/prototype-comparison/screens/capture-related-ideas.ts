import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'
import {getRelatedRows} from './get-related-rows.ts'
import {linkFirstRelatedIdea} from './link-first-related-idea.ts'
import {serveOneShortTitle} from './serve-one-short-title.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

/** All required parts are there, and one of the related Ideas is linked. */
export const captureRelatedIdeasScreen: ComparedScreen = {
  name: 'capture-related-ideas',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await serveOneShortTitle(page, 'Violin')
    await openCapture(page)
    await linkFirstRelatedIdea(page, 'Violin stand')
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await linkFirstRelatedIdea(page, 'Fridge')
  },
  parts: [
    sheetHeadPart,
    {
      name: 'Bricks',
      app: '.alx-sheet-header alx-spark-bricks svg',
      prototype: '.bricks > svg',
      alongside: 'Head of the sheet'
    },
    {
      name: 'Title of the sheet',
      ...findOnBothSides((page) =>
        findSheet(page)
          .first()
          .getByRole('heading', {name: 'Capture an Idea', exact: true})
      ),
      alongside: 'Head of the sheet'
    },
    {
      name: 'Line that says it is ready',
      app: '#capture-missing .alx-sheet-ready',
      prototype: '.sheet .left .ok',
      below: 'Title of the sheet'
    },
    {
      name: 'Icon of the line that says it is ready',
      app: '#capture-missing svg',
      prototype: '.sheet .left .ok svg',
      alongside: 'Line that says it is ready'
    },
    {
      name: 'Idea Type',
      ...findOnBothSides((page) =>
        findSheet(page).first().getByText('Idea Type', {exact: true})
      ),
      below: 'Head of the sheet',
      leaveOut: ['width']
    },
    {
      name: 'Chosen Idea Type',
      app: '.choices .alx-choice:nth-child(1)',
      prototype: '.types .chip:nth-child(1)',
      below: 'Idea Type'
    },
    {
      name: 'Swatch of an Idea Type',
      app: '.choices .alx-choice:nth-child(1) .alx-swatch',
      prototype: '.types .chip:nth-child(1) .swatch',
      alongside: 'Chosen Idea Type'
    },
    {
      name: 'Other Idea Type',
      app: '.choices .alx-choice:nth-child(2)',
      prototype: '.types .chip:nth-child(2)',
      below: 'Idea Type',
      after: 'Chosen Idea Type'
    },
    {
      name: 'Hint of the Idea Type',
      app: '#capture-idea-type-hint',
      prototype: '#cap-type-h',
      below: 'Chosen Idea Type'
    },
    {
      name: 'Heading of the related Ideas',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'Related Ideas', exact: true})
      ),
      below: 'Hint of the Idea Type'
    },
    {
      name: 'Related Idea',
      ...findOnBothSides((page) => getRelatedRows(page).first()),
      below: 'Heading of the related Ideas'
    },
    {
      name: 'Drawing of a related Idea',
      app: 'alx-related-ideas li:first-child alx-building svg',
      prototype: '.kins li:first-child .bld',
      alongside: 'Related Idea',
      // The Buildings are drawn differently, depending on type and stage.
      leaveOut: ['icon color', 'icon line width', 'icon line ends']
    },
    {
      name: 'Title of a related Idea',
      app: 'alx-related-ideas li:first-child .alx-sheet-match-title',
      prototype: '.kins li:first-child b',
      alongside: 'Related Idea',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Text of a related Idea',
      app: 'alx-related-ideas li:first-child .alx-sheet-match-about',
      prototype: '.kins li:first-child .cs1',
      below: 'Title of a related Idea',
      leaveOut: ['width']
    },
    {
      name: 'Link of a related Idea',
      app: 'alx-related-ideas li:first-child .link',
      prototype: '.kins li:first-child em',
      alongside: 'Related Idea'
    },
    {
      name: 'Arrow of a related Idea',
      app: 'alx-related-ideas li:first-child .alx-sheet-match > alx-icon svg',
      prototype: '.kins li:first-child .kin > svg',
      alongside: 'Related Idea'
    },
    {
      name: 'Add more',
      app: '.more',
      prototype: '.morebtn',
      below: 'Hint of the Idea Type',
      // As many related Ideas as the example has stand above it.
      leaveOut: ['space above']
    }
  ]
}
