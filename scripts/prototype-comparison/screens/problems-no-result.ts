import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProblemsParts} from './build-problems-parts.ts'
import {searchList} from './search-list.ts'

// Each is close enough to a Problem on its side that it names a similar one.
const MISSING_IN_APP = 'Bored on the train again'
const MISSING_IN_PROTOTYPE = 'Forgotten medicine again'

const getAddButton = (title: string) => (page: Page) =>
  page.locator('.empty').getByText(`Add “${title}”`, {exact: true})

/** A search that matches no Problem. */
export const problemsNoResultScreen: ComparedScreen = {
  name: 'problems-no-result',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: (page) => searchList(page, 'Problems', MISSING_IN_APP),
  prototypeAddress: '#/problems',
  preparePrototype: (page) =>
    searchList(page, 'Problems', MISSING_IN_PROTOTYPE),
  parts: [
    ...buildProblemsParts('first'),
    {
      name: 'Message',
      ...findOnBothSides('.empty p:first-child'),
      below: 'Chosen group',
      leaveOut: ['width']
    },
    {
      name: 'Add what was searched',
      app: getAddButton(MISSING_IN_APP),
      prototype: getAddButton(MISSING_IN_PROTOTYPE),
      below: 'Message',
      leaveOut: ['width']
    },
    {
      name: 'Icon of Add what was searched',
      app: (page) => getAddButton(MISSING_IN_APP)(page).locator('svg'),
      prototype: (page) =>
        getAddButton(MISSING_IN_PROTOTYPE)(page).locator('svg'),
      alongside: 'Add what was searched'
    },
    {
      name: 'Clear search',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Clear search', exact: true})
      ),
      below: 'Message',
      // It follows a button as wide as what was searched.
      leaveOut: ['distance from the left']
    },
    {
      name: 'Similar Problems',
      ...findOnBothSides((page) => page.getByText('Similar Problems:')),
      below: 'Clear search'
    },
    {
      name: 'First similar Problem',
      app: '.similar a',
      prototype: '.simlist a',
      below: 'Similar Problems',
      leaveOut: ['width']
    }
  ]
}
