import {getIdeaGroup} from '../../../e2e/get-idea-group.ts'
import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {chooseIdeaGroup} from './choose-idea-group.ts'
import {choosePrototypeGroup} from './choose-prototype-group.ts'
import {ideasParts} from './ideas-parts.ts'
import {FOLLOWS_THE_COUNTS} from './follows-the-counts.ts'

const SHOWN_GROUP = 'Explored'
const NEEDS_YOU_ISSUE = 503
const OTHER_GROUP = 'Shaped'

export const ideasScreen: ComparedScreen = {
  name: 'ideas',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: (page, size) => chooseIdeaGroup(page, size, SHOWN_GROUP),
  prototypeAddress: '#/',
  preparePrototype: (page, size) =>
    choosePrototypeGroup(page, size, SHOWN_GROUP),
  parts: [
    {
      name: 'Card with the next decision',
      ...findOnBothSides('.lead'),
      below: 'window',
      leftToIssue: NEEDS_YOU_ISSUE
    },
    {
      name: 'Group "Needs you"',
      ...findOnBothSides((page) => getIdeaGroup(page, 'Needs you')),
      below: 'Search',
      onlyOn: 'desktop',
      leftToIssue: NEEDS_YOU_ISSUE
    },
    ...changeParts(ideasParts, {
      Search: {
        // The card stands above it. Without a result there is none.
        leaveOut: ['space above']
      }
    }),
    {
      name: 'Chosen group',
      ...findOnBothSides((page) => getIdeaGroup(page, SHOWN_GROUP)),
      below: 'Search',
      leaveOut: FOLLOWS_THE_COUNTS,
      onlyOn: 'desktop'
    },
    {
      name: 'Other group',
      ...findOnBothSides((page) => getIdeaGroup(page, OTHER_GROUP)),
      below: 'Search',
      leaveOut: FOLLOWS_THE_COUNTS,
      onlyOn: 'desktop'
    },
    {
      name: 'Count of a group',
      alongside: 'Other group',
      app: (page) =>
        getIdeaGroup(page, OTHER_GROUP).locator('.alx-group-count'),
      prototype: (page) => getIdeaGroup(page, OTHER_GROUP).locator('.n'),
      leaveOut: FOLLOWS_THE_COUNTS,
      onlyOn: 'desktop'
    },
    {
      name: 'Idea',
      ...findOnBothSides('.tiles > li'),
      below: 'Search'
    },
    {
      name: 'Drawing of an Idea',
      alongside: 'Idea',
      ...findOnBothSides('.tiles svg'),
      leaveOut: ['icon color', 'icon line width', 'icon line ends']
    },
    {
      name: 'Title of an Idea',
      alongside: 'Idea',
      app: '.tiles .title',
      prototype: '.tiles b',
      leaveOut: ['width']
    },
    {
      name: 'Line below the Title',
      app: '.tiles .about',
      prototype: '.tiles a > span:last-child > :last-child',
      below: 'Title of an Idea',
      leaveOut: ['width']
    }
  ]
}
