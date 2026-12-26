import type {Page} from '@playwright/test'
import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {getIdeaGroup} from '../../../e2e/get-idea-group.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {FOLLOWS_THE_COUNTS} from './follows-the-counts.ts'
import {ideasParts} from './ideas-parts.ts'
import {searchList} from './search-list.ts'

const searchForSomething = async (page: Page): Promise<void> => {
  await searchList(page, 'Ideas', 'a')
}

/** A search that finds Ideas in several groups. */
export const ideasFoundScreen: ComparedScreen = {
  name: 'ideas-found',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: searchForSomething,
  prototypeAddress: '#/',
  preparePrototype: searchForSomething,
  parts: [
    ...changeParts(ideasParts, {
      // The digits of the count decide how much is left before the icon.
      'Menu of groups': {leaveOut: ['space beside the icon']}
    }),
    {
      name: 'All groups',
      ...findOnBothSides((page) => getIdeaGroup(page, 'All groups')),
      below: 'Search',
      leaveOut: FOLLOWS_THE_COUNTS,
      onlyOn: 'desktop'
    },
    {
      name: 'Group "Needs you"',
      ...findOnBothSides((page) => getIdeaGroup(page, 'Needs you')),
      below: 'Search',
      leaveOut: FOLLOWS_THE_COUNTS,
      onlyOn: 'desktop'
    },
    {
      name: 'Number of Ideas found',
      app: '.summary',
      prototype: '.found',
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'First Idea',
      ...findOnBothSides('.tiles > li'),
      below: 'Number of Ideas found'
    }
  ]
}
