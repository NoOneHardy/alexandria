import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import type {Measure} from '../measure.ts'

// Another open row may hold the word as well, such as the Hand-off Brief.
const getScaleRow = (page: Page) =>
  page.locator('alx-summary-row').filter({
    has: page.getByRole('button', {name: 'Scale', exact: true})
  })

const DRAWN_BY_CONTENT: readonly Measure[] = ['width', 'space inside left']

/**
 * What an Idea's page shows in every stage before Graduated. What stands above
 * "Move back or shelve" differs with the stage.
 */
export const buildIdeaParts = (aboveMoveBack: string): ComparedPart[] => [
  {
    name: 'Way back',
    app: '.back a',
    prototype: '.back',
    below: 'window'
  },
  {
    name: 'Icon of the way back',
    alongside: 'Way back',
    app: '.back svg',
    prototype: '.back svg'
  },
  {
    name: 'Stage card',
    app: (page) => page.getByRole('region', {name: 'Stage', exact: true}),
    prototype: 'aside',
    below: 'window',
    // What stands at its left edge depends on the stage.
    leaveOut: ['height', 'space inside left']
  },
  {
    name: 'Panel with the Buildings',
    alongside: 'Stage card',
    ...findOnBothSides('.growth'),
    // Its corners may be cut by the card instead.
    leaveOut: ['corners']
  },
  {
    name: 'Current stage',
    alongside: 'Panel with the Buildings',
    app: '.growth figure:first-child .stage-name',
    prototype: '.growth figure:first-child b',
    leaveOut: DRAWN_BY_CONTENT
  },
  {
    name: 'Building of the current stage',
    app: '.growth figure:first-child .form-name',
    prototype: '.growth figure:first-child small',
    below: 'Current stage',
    leaveOut: [...DRAWN_BY_CONTENT, 'distance from the left']
  },
  {
    name: 'Arrow to the next stage',
    alongside: 'Panel with the Buildings',
    app: '.growth > .arrow svg',
    prototype: '.growth > svg'
  },
  {
    name: 'Next stage',
    alongside: 'Panel with the Buildings',
    app: '.growth .next .stage-name',
    prototype: '.growth .to b',
    leaveOut: DRAWN_BY_CONTENT
  },
  {
    name: 'Move back or shelve',
    below: aboveMoveBack,
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'Move back or shelve', exact: true})
    )
  },
  {
    name: 'Arrow of Move back or shelve',
    alongside: 'Move back or shelve',
    ...findOnBothSides((page) =>
      page
        .getByRole('button', {name: 'Move back or shelve', exact: true})
        .locator('svg')
    )
  },
  {
    name: 'Idea Type',
    below: 'window',
    ...findOnBothSides('.kind'),
    leaveOut: ['width']
  },
  {
    name: 'Swatch of the Idea Type',
    alongside: 'Idea Type',
    app: '.kind .alx-swatch',
    prototype: '.kind .swatch',
    leaveOut: ['background', 'text color']
  },
  {
    name: 'History',
    below: 'window',
    app: (page) => page.getByRole('button', {name: 'History'}),
    prototype: '.hist'
  },
  {
    name: 'Icon of History',
    alongside: 'History',
    app: (page) => page.getByRole('button', {name: 'History'}).locator('svg'),
    prototype: '.hist svg'
  },
  {
    name: 'More',
    below: 'window',
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'More for this Idea', exact: true})
    )
  },
  {
    name: 'Icon of More',
    alongside: 'More',
    ...findOnBothSides((page) =>
      page
        .getByRole('button', {name: 'More for this Idea', exact: true})
        .locator('svg')
    )
  },
  {
    name: 'Title',
    app: 'h1:not(header *)',
    prototype: 'h1',
    below: 'window',
    // A long Title wraps.
    leaveOut: ['height']
  },
  {
    name: 'Core Statement',
    app: '.core-statement',
    prototype: '.core',
    below: 'Title',
    leaveOut: ['height']
  },
  {
    name: 'Rows',
    below: 'Core Statement',
    app: 'alx-summary-row >> xpath=..',
    prototype: '.secs',
    leaveOut: ['height'],
    onlyOn: 'desktop'
  },
  {
    // On the phone the card stands between the two.
    name: 'Rows below the card',
    below: 'Stage card',
    app: 'alx-summary-row >> xpath=..',
    prototype: '.secs',
    leaveOut: ['height'],
    onlyOn: 'phone'
  },
  {
    name: 'First row',
    below: 'window',
    app: 'alx-summary-row',
    prototype: '.sec',
    leaveOut: ['height', 'space inside left', 'space inside top']
  },
  {
    name: 'Line between two rows',
    below: 'First row',
    app: getScaleRow,
    prototype: '.sec:has(.tt:text-is("Scale"))',
    leaveOut: ['space inside top', 'space inside left']
  },
  {
    name: 'Name of a row',
    alongside: 'Line between two rows',
    app: (page) =>
      page
        .getByRole('button', {name: 'Scale', exact: true})
        .getByText('Scale', {exact: true}),
    prototype: '.sec .tt:text-is("Scale")',
    leaveOut: ['width', 'height', 'space inside left', 'space inside top']
  },
  {
    name: 'Summary of a row',
    alongside: 'Line between two rows',
    app: (page) => getScaleRow(page).locator('.summary'),
    prototype: '.sec:has(.tt:text-is("Scale")) .sum',
    leaveOut: ['width']
  },
  {
    name: 'Arrow of a row',
    alongside: 'Line between two rows',
    app: (page) =>
      page.getByRole('button', {name: 'Scale', exact: true}).locator('svg'),
    prototype: '.sec:has(.tt:text-is("Scale")) svg'
  }
]
