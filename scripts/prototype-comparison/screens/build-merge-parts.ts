import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const getSpark = (page: Page) =>
  page.getByRole('region', {name: 'New Spark', exact: true})

/** The view of a Merge by hand, with at least one Idea in it. */
export const buildMergeParts = (): ComparedPart[] => [
  {
    name: 'Way back',
    below: 'window',
    app: 'alx-merge-way-back a',
    prototype: '.back',
    leaveOut: ['width']
  },
  {
    name: 'Title of the view',
    below: 'Way back',
    ...findOnBothSides('main h1')
  },
  {
    name: 'What a Merge does',
    below: 'Title of the view',
    app: '.head .alx-muted',
    prototype: '.mh p.muted'
  },
  {
    name: 'Heading of the Ideas',
    below: 'What a Merge does',
    ...findOnBothSides('main h2')
  },
  {
    name: 'First Idea',
    below: 'Heading of the Ideas',
    app: 'alx-merge-original',
    prototype: '.or',
    leaveOut: ['height']
  },
  {
    name: 'Ground of its Building',
    alongside: 'First Idea',
    app: 'alx-merge-original .ground',
    prototype: '.ob'
  },
  {
    name: 'Its Building',
    alongside: 'First Idea',
    app: 'alx-merge-original svg',
    prototype: '.ob svg'
  },
  {
    name: 'Its Title',
    alongside: 'First Idea',
    app: 'alx-merge-original h3',
    prototype: '.or h3',
    leaveOut: ['width', 'height']
  },
  {
    name: 'Its stage and Idea Type',
    below: 'Its Title',
    app: 'alx-merge-original .stage',
    prototype: '.or .fx',
    leaveOut: ['width']
  },
  {
    name: 'Button that leaves it out',
    alongside: 'First Idea',
    app: 'alx-merge-original .alx-icon-button',
    prototype: '.or .ib'
  },
  {
    name: 'Its Core Statement',
    below: 'Its stage and Idea Type',
    app: 'alx-merge-original .heading + p',
    prototype: '.oh + p',
    leaveOut: ['height']
  },
  {
    name: 'Use this text',
    below: 'Its Core Statement',
    app: 'alx-merge-original .alx-link',
    prototype: '.or .lnk'
  },
  {
    name: 'Goes along',
    below: 'Use this text',
    app: 'alx-merge-original dt:first-of-type',
    prototype: '.gs dt:first-of-type'
  },
  {
    name: 'Its Problem',
    alongside: 'First Idea',
    app: 'alx-merge-original dd p',
    prototype: '.gs dd p',
    leaveOut: ['width', 'height', 'space above']
  },
  {
    name: 'What opens its Questions and Assumptions',
    below: 'Its Problem',
    app: 'alx-merge-original summary',
    prototype: '.go summary',
    leaveOut: ['width']
  },
  {
    name: 'What stays behind',
    alongside: 'First Idea',
    app: 'alx-merge-original dd:last-of-type',
    prototype: '.gs dd:last-of-type',
    leaveOut: ['height', 'distance from the top of the part beside it']
  },
  {
    name: 'Heading of the search',
    below: 'window',
    app: '.add h3',
    prototype: '.addb h3',
    leaveOut: ['space above']
  },
  {
    name: 'Search',
    below: 'Heading of the search',
    ...findOnBothSides((page) =>
      page.getByRole('searchbox', {name: 'Search Ideas to merge', exact: true})
    )
  },
  {
    name: 'Offered Ideas',
    below: 'Search',
    app: '.offers',
    prototype: '.plist'
  },
  {
    name: 'First offered Idea',
    alongside: 'Offered Ideas',
    app: '.offers button',
    prototype: '.plist button',
    leaveOut: ['height']
  },
  {
    name: 'Building of the first offered Idea',
    alongside: 'First offered Idea',
    app: '.offers button svg',
    prototype: '.plist button svg',
    // The Ideas differ in their Idea Type and in how often their Title wraps.
    leaveOut: ['icon color', 'distance from the top of the part beside it']
  },
  {
    name: 'Title of the first offered Idea',
    alongside: 'First offered Idea',
    app: '.offers .title',
    prototype: '.plist b',
    leaveOut: ['height']
  },
  {
    name: 'Note of the first offered Idea',
    below: 'Title of the first offered Idea',
    app: '.offers .note',
    prototype: '.plist small',
    leaveOut: ['height']
  },
  {
    name: 'Core Statement of the first offered Idea',
    below: 'Note of the first offered Idea',
    app: '.offers .core-statement',
    prototype: '.plist .cs1'
  },
  {
    name: 'New Spark',
    alongside: 'Heading of the Ideas',
    app: '.spark',
    prototype: '.ns',
    onlyOn: 'desktop',
    leaveOut: ['height']
  },
  {
    name: 'Ground of the new Spark',
    below: 'window',
    app: '.spark .ground',
    prototype: '.nb',
    leaveOut: ['space above']
  },
  {
    name: 'Dashed Brick',
    alongside: 'Ground of the new Spark',
    app: '.spark .ground svg',
    prototype: '.nb svg'
  },
  {
    name: 'Starts as a Brick',
    alongside: 'Ground of the new Spark',
    ...findOnBothSides((page) =>
      page.getByText('starts as a Brick', {exact: true})
    )
  },
  {
    name: 'Label of the Title',
    below: 'Ground of the new Spark',
    ...findOnBothSides((page) =>
      getSpark(page).getByText('Title', {exact: true})
    ),
    leaveOut: ['width']
  },
  {
    name: 'Title',
    below: 'Label of the Title',
    ...findOnBothSides((page) => page.getByLabel('Title', {exact: true}))
  },
  {
    name: 'Label of the Core Statement',
    below: 'Title',
    ...findOnBothSides((page) =>
      getSpark(page).getByText('Core Statement', {exact: true})
    ),
    leaveOut: ['width']
  },
  {
    name: 'Core Statement',
    below: 'Label of the Core Statement',
    ...findOnBothSides((page) =>
      page.getByLabel('Core Statement', {exact: true})
    )
  },
  {
    name: 'Name of the Idea Types',
    below: 'Core Statement',
    ...findOnBothSides((page) => page.getByText('Idea Type', {exact: true})),
    leaveOut: ['width']
  },
  {
    name: 'First Idea Type',
    below: 'Name of the Idea Types',
    app: '.types .alx-choice:nth-child(1)',
    prototype: '.types label:nth-of-type(1)'
  },
  {
    name: 'Second Idea Type',
    alongside: 'First Idea Type',
    after: 'First Idea Type',
    app: '.types .alx-choice:nth-child(2)',
    prototype: '.types label:nth-of-type(2)'
  },
  {
    name: 'Chosen Idea Type',
    below: 'First Idea Type',
    app: '.types .alx-choice:has(:checked)',
    prototype: '.types label.on'
  },
  {
    name: 'What it starts with',
    below: 'First Idea Type',
    app: '.totals',
    prototype: '.tot',
    // Only Ideas of different types have a hint above it.
    leaveOut: ['height', 'space above']
  },
  {
    name: 'First number',
    alongside: 'What it starts with',
    app: '.totals b',
    prototype: '.tot b',
    leaveOut: ['width']
  }
]
