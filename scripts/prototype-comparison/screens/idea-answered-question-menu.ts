import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildMenuParts} from './build-menu-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {openRowMenu} from './open-row-menu.ts'

const findButton = (page: Page): Locator =>
  page.getByRole('button', {name: /^More for “/}).nth(2)

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Questions')
  await openRowMenu(findButton(page))
}

/** What can be done with an answered Question. */
export const ideaAnsweredQuestionMenuScreen: ComparedScreen = {
  name: 'idea-answered-question-menu',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    ...buildMenuParts(findButton, [
      {name: 'Reopen', hint: 'Sets the answer aside'},
      {
        name: 'Mark Blocking',
        hint: 'Must be answered before the Idea can be Shaped'
      },
      {name: 'Reword'},
      {name: 'Revise the answer'}
    ])
  ]
}
