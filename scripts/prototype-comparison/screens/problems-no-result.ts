import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProblemsParts} from './build-problems-parts.ts'
import {searchList} from './search-list.ts'

// Close enough to a Problem of the prototype that it names a similar one.
const MISSING_TITLE = 'Forgotten medicine again'

const searchForNothing = (page: Page): Promise<void> =>
  searchList(page, 'Problems', MISSING_TITLE)

const getAddButton = (page: Page) =>
  page.locator('.empty').getByText(`Add “${MISSING_TITLE}”`, {exact: true})

/** A search that matches no Problem. */
export const problemsNoResultScreen: ComparedScreen = {
  name: 'problems-no-result',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: searchForNothing,
  prototypeAddress: '#/problems',
  preparePrototype: searchForNothing,
  parts: [
    ...buildProblemsParts('first'),
    {name: 'Message', ...findOnBothSides('.empty p'), below: 'Chosen group'},
    {
      name: 'Add what was searched',
      ...findOnBothSides(getAddButton),
      below: 'Message'
    },
    {
      name: 'Icon of Add what was searched',
      ...findOnBothSides((page) => getAddButton(page).locator('svg')),
      alongside: 'Add what was searched'
    },
    {
      name: 'Clear search',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Clear search', exact: true})
      ),
      below: 'Message'
    },
    {
      name: 'Similar Problems',
      ...findOnBothSides((page) => page.getByText('Similar Problems:')),
      below: 'Clear search',
      leftToIssue: 508
    }
  ]
}
