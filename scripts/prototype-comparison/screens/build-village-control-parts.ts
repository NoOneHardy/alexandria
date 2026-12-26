import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The buttons that zoom the Village and show the whole of it. */
export function buildVillageControlParts(): ComparedPart[] {
  return [
    {
      name: 'Controls',
      ...findOnBothSides((page) =>
        page.getByRole('group', {name: 'View', exact: true})
      ),
      below: 'window'
    },
    ...buildButtonParts('Zoom in'),
    ...buildButtonParts('Zoom out'),
    ...buildButtonParts('Show the whole Village')
  ]
}

function buildButtonParts(name: string): ComparedPart[] {
  const getButton = (page: Page) =>
    page.getByRole('button', {name, exact: true})
  return [
    {name, ...findOnBothSides(getButton), alongside: 'Controls'},
    {
      name: `Icon of ${name}`,
      ...findOnBothSides((page) => getButton(page).locator('svg')),
      alongside: name
    }
  ]
}
