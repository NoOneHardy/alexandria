import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'

const chooseIdea = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await sheet.getByRole('button', {name: /^Add more/}).click()
  await sheet.getByRole('button', {name: 'Link an Idea', exact: true}).click()
  await sheet.locator('.picks button, .alx-match').first().click()
}

/** An Idea was chosen in the search, and now the kind of its Link. */
export const captureLinkKindsScreen: ComparedScreen = {
  name: 'capture-link-kinds',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await chooseIdea(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: chooseIdea,
  parts: [
    {
      name: 'Chosen Idea',
      app: '.alx-match[aria-expanded=true]',
      prototype: '.picks [aria-expanded=true]',
      below: 'window',
      // Its text decides how often it wraps, and the form how far it scrolls.
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Your new Idea',
      app: '.lead-in',
      prototype: '.relrow > p',
      below: 'Chosen Idea'
    },
    {
      name: 'Kind of Link',
      app: 'alx-link-type-choice button:first-child',
      prototype: '.rels button:first-child',
      below: 'Your new Idea'
    },
    {
      name: 'Name of a kind of Link',
      app: 'alx-link-type-choice button:first-child .label',
      prototype: '.rels button:first-child b',
      alongside: 'Kind of Link',
      leaveOut: ['width']
    },
    {
      name: 'Last kind of Link',
      app: 'alx-link-type-choice button:last-child',
      prototype: '.rels button:last-child',
      below: 'Your new Idea'
    }
  ]
}
