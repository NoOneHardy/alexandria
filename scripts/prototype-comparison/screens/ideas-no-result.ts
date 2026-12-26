import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {ideasParts} from './ideas-parts.ts'

const searchForNothing = async (page: Page): Promise<void> => {
  const search = page.getByRole('searchbox', {
    name: 'Search Ideas',
    exact: true
  })
  await search.fill('nothing matches this')
  // What is focused has another border.
  await search.blur()
  await page.getByText('Clear search and filters').waitFor()
}

// The search hides the card with the next decision (#503), so this state also
// shows how high on the page the search starts.
export const ideasNoResultScreen: ComparedScreen = {
  name: 'ideas-no-result',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: searchForNothing,
  prototypeAddress: '#/',
  preparePrototype: searchForNothing,
  parts: [
    ...ideasParts,
    {
      name: 'Number of Ideas found',
      app: '.summary',
      prototype: '.found',
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'Message',
      app: '.no-result p',
      prototype: '.empty p',
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'Clear search and filters',
      ...findOnBothSides((page) =>
        page.getByRole('button', {
          name: 'Clear search and filters',
          exact: true
        })
      ),
      below: 'Message'
    }
  ]
}
