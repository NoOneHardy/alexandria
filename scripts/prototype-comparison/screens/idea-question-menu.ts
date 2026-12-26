import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildMenuParts} from './build-menu-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {openRowMenu} from './open-row-menu.ts'

const findButton = (page: Page): Locator =>
  page
    .locator('li')
    .filter({has: page.getByRole('button', {name: /^Answer: /})})
    .nth(1)
    .getByRole('button', {name: /^More for “/})

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Questions')
  await openRowMenu(findButton(page))
}

/** What can be done with an open Question. */
export const ideaQuestionMenuScreen: ComparedScreen = {
  name: 'idea-question-menu',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    ...buildMenuParts(findButton, [
      {
        name: 'Mark Blocking',
        hint: 'Must be answered before the Idea can be Shaped'
      },
      {name: 'Reword'}
    ])
  ]
}
