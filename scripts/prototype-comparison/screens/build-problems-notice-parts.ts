import type {Locator, Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The card in place of the Problems, with its one way on. */
export function buildProblemsNoticeParts(
  wayOn: string,
  getWayOn: (page: Page) => Locator
): ComparedPart[] {
  return [
    {name: 'Card', app: '.alx-notice', prototype: '.lead', below: 'window'},
    {
      name: 'Title',
      ...findOnBothSides((page) => page.getByRole('heading', {level: 1})),
      alongside: 'Card'
    },
    {
      name: 'Text',
      app: '.alx-notice p',
      prototype: '.lead p',
      below: 'Title'
    },
    {name: wayOn, ...findOnBothSides(getWayOn), below: 'Text'}
  ]
}
