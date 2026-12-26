import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {FOLLOWS_THE_COUNTS} from './follows-the-counts.ts'

const getGroup = (page: Page, chosen: boolean) =>
  page
    .getByRole('group', {name: 'Groups of Problems', exact: true})
    .getByRole('button', {pressed: chosen})

/**
 * Search, button and groups, which stand above the Problems in every state. "All
 * Problems" is the first group and "No Ideas yet" the last.
 */
export function buildProblemsParts(
  chosenGroup: 'first' | 'last'
): readonly ComparedPart[] {
  return [
    {
      name: 'Search',
      ...findOnBothSides('.search input'),
      below: 'window'
    },
    {
      name: 'Icon of the search',
      alongside: 'Search',
      ...findOnBothSides('.search svg')
    },
    {
      name: 'Add a Problem',
      app: '.add-button',
      prototype: '.addp',
      after: 'Search',
      below: 'window'
    },
    {
      name: 'Icon of Add a Problem',
      alongside: 'Add a Problem',
      app: '.add-button svg',
      prototype: '.addp svg'
    },
    {
      name: 'Chosen group',
      ...(chosenGroup === 'last' && {after: 'Other group'}),
      ...findOnBothSides((page) => getGroup(page, true)),
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'Other group',
      ...(chosenGroup === 'first' && {after: 'Chosen group'}),
      ...findOnBothSides((page) => getGroup(page, false)),
      below: 'Search',
      leaveOut: ['width']
    },
    {
      name: 'Count of a group',
      alongside: 'Other group',
      app: (page) => getGroup(page, false).locator('.alx-group-count'),
      prototype: (page) => getGroup(page, false).locator('.n'),
      leaveOut: FOLLOWS_THE_COUNTS
    }
  ]
}
