import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const APP = 'alx-new-problem'
const PROTOTYPE = '.newprob'

/** The two fields of a new Problem in the capture form. */
export const newProblemParts: readonly ComparedPart[] = [
  {
    name: 'Area of the new Problem',
    app: `${APP} .alx-open-form`,
    prototype: PROTOTYPE,
    below: 'window',
    // The example decides what is similar, and the form how far it is scrolled.
    leaveOut: ['height', 'space above']
  },
  {
    name: 'New Problem',
    app: `${APP} .heading`,
    prototype: `${PROTOTYPE} .nplabel`,
    alongside: 'Area of the new Problem'
  },
  {
    name: 'Label of the Title',
    app: `${APP} alx-title-field label`,
    prototype: `${PROTOTYPE} .f-title label`,
    below: 'New Problem',
    leaveOut: ['width']
  },
  {
    name: 'Title',
    app: `${APP} input`,
    prototype: `${PROTOTYPE} input`,
    below: 'Label of the Title'
  },
  {
    name: 'Label of the statement',
    app: `${APP} alx-field:has(> textarea) label`,
    prototype: `${PROTOTYPE} .fld:has(textarea) label`,
    below: 'Title',
    leaveOut: ['width']
  },
  {
    name: 'Statement',
    app: `${APP} textarea`,
    prototype: `${PROTOTYPE} textarea`,
    below: 'Label of the statement'
  },
  {
    name: 'Back',
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'Back to the search', exact: true})
    ),
    alongside: 'Add and link'
  },
  {
    name: 'Add and link',
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'Add and link', exact: true})
    ),
    alongside: 'Back',
    after: 'Back'
  }
]
