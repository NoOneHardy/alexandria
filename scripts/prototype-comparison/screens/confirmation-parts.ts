import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'

const getPrototypeDialog = (page: Page) => page.locator('dialog[open]')

/** What the confirmation of a final action shows. */
export const confirmationParts: readonly ComparedPart[] = [
  {
    name: 'Dialog',
    app: (page) => page.getByRole('dialog'),
    prototype: getPrototypeDialog,
    below: 'window',
    // The Title and what the text names set how many lines there are, and the
    // dialog stands in the middle.
    leaveOut: ['height', 'space above']
  },
  {
    name: 'Title of the dialog',
    alongside: 'Dialog',
    app: (page) => page.getByRole('dialog').getByRole('heading'),
    prototype: (page) => getPrototypeDialog(page).locator('h2'),
    leaveOut: ['height']
  },
  {
    name: 'Text of the dialog',
    below: 'Title of the dialog',
    app: (page) => page.getByRole('dialog').getByRole('paragraph'),
    prototype: (page) => getPrototypeDialog(page).locator('p'),
    leaveOut: ['height']
  },
  {
    name: 'Change nothing',
    below: 'Text of the dialog',
    app: (page) => page.getByRole('dialog').getByRole('button').first(),
    prototype: (page) => getPrototypeDialog(page).getByRole('button').first()
  },
  {
    name: 'Delete',
    alongside: 'Change nothing',
    after: 'Change nothing',
    app: (page) => page.getByRole('dialog').getByRole('button').last(),
    prototype: (page) => getPrototypeDialog(page).getByRole('button').last()
  }
]
