import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildMenuParts} from './build-menu-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {openRowMenu} from './open-row-menu.ts'

const findButton = (page: Page): Locator =>
  page
    .locator('li')
    .filter({hasText: 'Untested'})
    .getByRole('button', {name: /^More for “/})

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Assumptions')
  await openRowMenu(findButton(page))
}

/** What can be done with an Assumption. */
export const ideaAssumptionMenuScreen: ComparedScreen = {
  name: 'idea-assumption-menu',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    ...buildMenuParts(findButton, [
      {name: 'Change state or note'},
      {name: 'Reword'}
    ])
  ]
}
