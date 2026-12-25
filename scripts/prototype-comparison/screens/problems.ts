import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {FOLLOWS_THE_COUNTS} from './follows-the-counts.ts'

const getGroups = (page: Page) =>
  page.getByRole('group', {name: 'Groups of Problems', exact: true})

/** The list of Problems. On the desktop the first one is opened beside it. */
export const problemsScreen: ComparedScreen = {
  name: 'problems',
  design: 'problems',
  appAddress: () => '/problems',
  prototypeAddress: '#/problems',
  parts: [
    {
      name: 'Arrow beside Capture',
      app: (page) =>
        page.getByRole('button', {name: 'Capture an Idea or add a Problem'}),
      prototype: '.capmore',
      below: 'window',
      leftToIssue: 508
    },
    {
      name: 'Search',
      app: '.find > :first-child',
      prototype: '.search input',
      below: 'window'
    },
    {
      name: 'Icon of the search',
      alongside: 'Search',
      app: '.find svg',
      prototype: '.search svg'
    },
    {
      name: 'Add a Problem',
      app: (page) =>
        page.getByRole('button', {name: 'Add a Problem', exact: true}),
      prototype: '.addp',
      after: 'Search',
      below: 'window'
    },
    {
      name: 'Icon of Add a Problem',
      alongside: 'Add a Problem',
      app: (page) =>
        page
          .getByRole('button', {name: 'Add a Problem', exact: true})
          .locator('svg'),
      prototype: '.addp svg'
    },
    {
      name: 'Chosen group',
      ...findOnBothSides((page) =>
        getGroups(page).getByRole('button', {name: 'All Problems'})
      ),
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'Other group',
      ...findOnBothSides((page) =>
        getGroups(page).getByRole('button', {name: 'No Ideas yet'})
      ),
      below: 'Search',
      after: 'Chosen group',
      leaveOut: ['width']
    },
    {
      name: 'Count of a group',
      alongside: 'Other group',
      app: (page) =>
        getGroups(page)
          .getByRole('button', {name: 'No Ideas yet'})
          .locator('.count'),
      prototype: (page) =>
        getGroups(page)
          .getByRole('button', {name: 'No Ideas yet'})
          .locator('.n'),
      leaveOut: FOLLOWS_THE_COUNTS
    },
    {
      name: 'Opened Problem in the list',
      app: '.rows > li:first-child',
      prototype: '.plist > li:first-child a',
      below: 'Chosen group',
      // How many Buildings stand at its end depends on the Problem.
      leaveOut: ['space beside the icon']
    },
    {
      name: 'Other Problem in the list',
      app: '.rows > li:nth-child(2)',
      prototype: '.plist > li:nth-child(2) a',
      below: 'Opened Problem in the list',
      leaveOut: ['space beside the icon']
    },
    {
      name: 'Title of a Problem',
      alongside: 'Other Problem in the list',
      app: '.rows > li:nth-child(2) .row-title',
      prototype: '.plist > li:nth-child(2) b',
      leaveOut: ['width']
    },
    {
      name: 'Statement of a Problem',
      app: '.rows > li:nth-child(2) .row-statement',
      prototype: '.plist > li:nth-child(2) .cs1',
      below: 'Title of a Problem',
      leaveOut: ['width']
    },
    {
      name: 'Number of Ideas',
      alongside: 'Other Problem in the list',
      app: '.rows > li:nth-child(2) .idea-count',
      prototype: '.plist > li:nth-child(2) .num',
      leaveOut: ['width']
    }
  ]
}
