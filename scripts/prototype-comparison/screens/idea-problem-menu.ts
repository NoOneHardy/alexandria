import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildMenuParts} from './build-menu-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {openRowMenu} from './open-row-menu.ts'

const findButton = (page: Page): Locator =>
  page.getByRole('button', {name: /^More for (?!this|“)/}).first()

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Problems')
  await openRowMenu(findButton(page))
}

/** What can be done with a Problem of an Idea. */
export const ideaProblemMenuScreen: ComparedScreen = {
  name: 'idea-problem-menu',
  design: 'problems',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    ...buildMenuParts(findButton, [
      {name: 'Open Problem'},
      {name: 'Unlink from this Idea'}
    ])
  ]
}
