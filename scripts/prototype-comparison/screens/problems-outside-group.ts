import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProblemsParts} from './build-problems-parts.ts'
import {searchList} from './search-list.ts'

const searchOutsideGroup = async (page: Page, text: string): Promise<void> => {
  await page
    .getByRole('group', {name: 'Groups of Problems', exact: true})
    .getByRole('button', {name: 'No Ideas yet'})
    .click()
  await searchList(page, 'Problems', text)
}

/** Only a Problem outside the chosen group matches the search. */
export const problemsOutsideGroupScreen: ComparedScreen = {
  name: 'problems-outside-group',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: (page) => searchOutsideGroup(page, 'cold tea graduated'),
  prototypeAddress: '#/problems',
  preparePrototype: (page) => searchOutsideGroup(page, 'forgotten medicine'),
  parts: [
    ...buildProblemsParts('last'),
    {
      name: 'Message',
      ...findOnBothSides('.empty p'),
      below: 'Chosen group',
      leaveOut: ['width', 'height']
    },
    {
      name: 'Show the match',
      ...findOnBothSides((page) =>
        page.getByRole('button', {
          name: 'Show the match in All Problems',
          exact: true
        })
      ),
      below: 'Message'
    }
  ]
}
