import type {Page} from '@playwright/test'
import {getIdeaGroup} from '../../../e2e/get-idea-group.ts'
import {getIdeaGroupMenu} from '../../../e2e/get-idea-group-menu.ts'
import {changeParts} from '../change-parts.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {ideasParts} from './ideas-parts.ts'
import {FOLLOWS_THE_COUNTS} from './follows-the-counts.ts'

const SHOWN_GROUP = 'Explored'
const NEEDS_YOU_ISSUE = 503
const OTHER_GROUP = 'Shaped'

export const ideasScreen: ComparedScreen = {
  name: 'ideas',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page, size) => {
    if (size === 'desktop') await getIdeaGroup(page, SHOWN_GROUP).click()
    else {
      await getIdeaGroupMenu(page).click()
      await page.getByRole('menuitemradio', {name: SHOWN_GROUP}).click()
      await page.getByRole('menuitemradio').first().waitFor({state: 'hidden'})
    }
  },
  prototypeAddress: '#/',
  preparePrototype: async (page, size) => {
    if (size === 'phone') await page.locator('.gmenu .btn').click()
    await getPrototypeGroup(page, size).click()
  },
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
      app: (page) => getIdeaGroup(page, OTHER_GROUP).locator('.count'),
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
      app: (page) => page.locator('.tiles').getByRole('link'),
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

function getPrototypeGroup(page: Page, size: 'desktop' | 'phone') {
  return size === 'desktop'
    ? getIdeaGroup(page, SHOWN_GROUP)
    : page.locator('.gmenu .menu button').filter({hasText: SHOWN_GROUP})
}
