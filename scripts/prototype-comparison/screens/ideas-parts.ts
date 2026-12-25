import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** Search, filters and groups, which stand above the Ideas in every state. */
export const ideasParts: readonly ComparedPart[] = [
  {
    name: 'Search',
    below: 'window',
    app: '.find .search',
    prototype: '.search input'
  },
  {
    name: 'Icon of the search',
    alongside: 'Search',
    app: '.search svg',
    prototype: '.search svg'
  },
  {
    name: 'Filter by Idea Type',
    alongside: 'Search',
    app: '.filters > :nth-child(1)',
    prototype: '.filters > :nth-child(1)',
    onlyOn: 'desktop'
  },
  {
    name: 'Filter by Problem',
    alongside: 'Search',
    app: '.filters > :nth-child(2)',
    prototype: '.filters > :nth-child(2)',
    onlyOn: 'desktop'
  },
  {
    name: 'Menu of groups',
    alongside: 'Search',
    app: (page) => page.getByRole('button', {name: 'Group of Ideas: '}),
    prototype: '.gmenu .btn',
    // Its width follows the count.
    leaveOut: ['width'],
    onlyOn: 'phone'
  },
  {
    name: 'Button for the filters',
    alongside: 'Search',
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'Filters', exact: true})
    ),
    onlyOn: 'phone'
  }
]
