import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildOpenRowPart} from './build-open-row-part.ts'
import {openIdeaRow} from './open-idea-row.ts'
import {openRowMenu} from './open-row-menu.ts'
import {buildMenuParts} from './build-menu-parts.ts'

const findButton = (page: Page): Locator =>
  page.getByRole('button', {name: 'More for the First Step', exact: true})

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'First Step')
  await openRowMenu(findButton(page))
}

/** The First Step of an Idea, with its menu open. */
export const ideaFirstStepRowScreen: ComparedScreen = {
  name: 'idea-first-step-row',
  design: 'graduate-an-idea',
  appAddress: ({readyIdea}) => readyIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/lantern',
  preparePrototype: prepare,
  parts: [
    buildOpenRowPart('First Step'),
    {
      name: 'First Step',
      below: 'Open row',
      app: 'alx-idea-first-step p',
      prototype: '.item .step',
      leaveOut: ['width', 'height']
    },
    {
      name: 'More',
      alongside: 'First Step',
      app: 'alx-idea-first-step .alx-icon-button',
      prototype: (page) =>
        page.getByRole('button', {name: 'More for the First Step'})
    },
    ...buildMenuParts(findButton, [{name: 'Rewrite'}, {name: 'Clear'}])
  ]
}
