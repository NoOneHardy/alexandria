import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** A form on an Idea's page, without its fields. */
export const buildIdeaFormParts = (
  save: string,
  aboveSave: string
): ComparedPart[] => [
  {name: 'Form', below: 'window', ...findOnBothSides('main form')},
  {
    name: 'Label',
    alongside: 'Form',
    app: 'main form :is(label, legend)',
    prototype: 'main form :is(label, legend)',
    leaveOut: ['width']
  },
  {
    name: save,
    below: aboveSave,
    ...findOnBothSides((page: Page) =>
      page.locator('form').getByRole('button', {name: save, exact: true})
    )
  },
  {
    name: 'Cancel',
    alongside: save,
    after: save,
    ...findOnBothSides((page: Page) =>
      page.locator('form').getByRole('button', {name: 'Cancel', exact: true})
    )
  }
]
