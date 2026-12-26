import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'

// The button to remove stands at the end, however long the Title is.
const FOLLOWS_THE_TITLE = ['space beside the icon'] as const

const findButton = (name: string | RegExp) =>
  findOnBothSides((page) =>
    findSheet(page).getByRole('button', {name, exact: true})
  )

const findEntry = (name: string) =>
  findOnBothSides((page) => page.getByLabel(name, {exact: true}))

const findHeading = (name: string) =>
  findOnBothSides((page) => page.getByRole('heading', {name, exact: true}))

/** Opens "Add more" and puts something into each of its parts. */
const fillMore = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  const press = (name: string | RegExp) =>
    sheet.getByRole('button', {name, exact: true}).click()
  await press(/^Add more/)
  await press('Add a Question')
  await page.getByLabel('Question 1', {exact: true}).fill('How loud is it?')
  await press('Add another Question')
  await page.getByLabel('Question 2', {exact: true}).fill('x'.repeat(301))
  await press(/^Large/)
  await press('Link a Problem')
  await sheet.locator('.picks button, .alx-match').first().click()
  await press('Link an Idea')
  await sheet.locator('.picks button, .alx-match').first().click()
  await sheet
    .getByRole('button')
    .filter({has: page.getByText('Builds On', {exact: true})})
    .click()
  await page.getByLabel('Title', {exact: true}).fill('Violin')
  await page.getByLabel('Core Statement', {exact: true}).fill('x')
  await sheet.getByRole('radio', {name: 'Software', exact: true}).check()
  await press('Capture')
  await page.getByText('Shorten it to 300 characters.').waitFor()
  await sheet
    .getByRole('button', {name: 'Add another Question', exact: true})
    .scrollIntoViewIfNeeded()
}

/** The heading and the "Add …" line of a part that holds nothing yet. */
const listParts = ({
  title,
  add,
  below,
  last
}: {
  title: string
  add: string
  below: string
  last: string
}): ComparedPart[] => [
  {name: title, ...findHeading(title), below},
  {name: add, ...findButton(add), below: last}
]

/** "Add more" with something in each of its parts. */
export const captureMoreScreen: ComparedScreen = {
  name: 'capture-more',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await fillMore(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: fillMore,
  parts: [
    {
      name: 'Add more',
      app: '.more',
      prototype: '.morebtn',
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'Icon of Add more',
      app: '.more svg',
      prototype: '.morebtn svg',
      alongside: 'Add more'
    },
    {
      name: 'Name of Add more',
      app: '.more-label',
      prototype: '.morebtn b',
      alongside: 'Add more',
      leaveOut: ['width']
    },
    {
      name: 'What Add more holds',
      app: '.more .alx-option-hint',
      prototype: '.morebtn small',
      below: 'Name of Add more',
      leaveOut: ['width']
    },
    {
      name: 'Part of the Questions',
      app: '.part:nth-of-type(1)',
      prototype: '.part:nth-of-type(1)',
      below: 'Add more'
    },
    {
      name: 'Questions',
      ...findHeading('Questions'),
      alongside: 'Part of the Questions'
    },
    {name: 'Question', ...findEntry('Question 1'), below: 'Questions'},
    {
      name: 'Remove a Question',
      ...findButton('Remove Question 1'),
      alongside: 'Question',
      after: 'Question'
    },
    {
      name: 'Icon of Remove a Question',
      app: 'alx-entry-list li:first-child button svg',
      prototype: '.ents li:first-child .ib svg',
      alongside: 'Remove a Question'
    },
    {
      name: 'Question that is too long',
      ...findEntry('Question 2'),
      below: 'Question'
    },
    {
      name: 'Error of a Question',
      app: 'alx-entry-list .note .text',
      prototype: '.ents .hint',
      below: 'Question that is too long',
      // The prototype's line also holds the count at its end.
      leaveOut: ['width']
    },
    {
      name: 'Count of a Question',
      ...findOnBothSides((page) => page.getByText('301 / 300', {exact: true})),
      below: 'Question that is too long'
    },
    {
      name: 'Add another Question',
      ...findButton('Add another Question'),
      below: 'Error of a Question'
    },
    ...listParts({
      title: 'Assumptions',
      add: 'Add an Assumption',
      below: 'Add another Question',
      last: 'Assumptions'
    }),
    {name: 'Scale', ...findHeading('Scale'), below: 'Add an Assumption'},
    {
      name: 'Other Scale',
      app: '.scales > :first-child',
      prototype: '.chip.two:first-child',
      below: 'Scale'
    },
    {
      name: 'Chosen Scale',
      app: '.scales > :last-child',
      prototype: '.chip.two:last-child',
      below: 'Scale'
    },
    {
      name: 'Name of the Scale',
      app: '.scales > :last-child .scale-label',
      prototype: '.chip.two:last-child b',
      alongside: 'Chosen Scale',
      leaveOut: ['width']
    },
    {
      name: 'Explanation of the Scale',
      app: '.scales > :last-child .alx-option-hint',
      prototype: '.chip.two:last-child small',
      below: 'Name of the Scale',
      leaveOut: ['width']
    },
    {name: 'Problems', ...findHeading('Problems'), below: 'Chosen Scale'},
    {
      name: 'Linked Problem',
      app: 'alx-capture-problems li',
      prototype: '.part:nth-of-type(4) .got',
      below: 'Problems',
      leaveOut: FOLLOWS_THE_TITLE
    },
    {
      name: 'Title of the linked Problem',
      app: 'alx-capture-problems li .title',
      prototype: '.part:nth-of-type(4) .got b',
      alongside: 'Linked Problem',
      leaveOut: ['width']
    },
    {
      name: 'Unlink the Problem',
      app: 'alx-capture-problems li button',
      prototype: '.part:nth-of-type(4) .got button',
      alongside: 'Linked Problem'
    },
    {
      name: 'Link another Problem',
      ...findButton('Link another Problem'),
      below: 'Linked Problem'
    },
    {name: 'Links', ...findHeading('Links'), below: 'Link another Problem'},
    {
      name: 'Linked Idea',
      app: 'alx-capture-links li',
      prototype: '.part:nth-of-type(5) .got',
      below: 'Links',
      leaveOut: FOLLOWS_THE_TITLE
    },
    {
      name: 'Kind of the Link',
      app: 'alx-capture-links li .alx-option-hint',
      prototype: '.part:nth-of-type(5) .got small',
      alongside: 'Linked Idea',
      leaveOut: ['width']
    },
    {
      name: 'Link another Idea',
      ...findButton('Link another Idea'),
      below: 'Linked Idea'
    }
  ]
}
