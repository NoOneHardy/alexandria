import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {findSheet} from './find-sheet.ts'

/** A search in the capture form for something to link. */
export function buildSearchScreen({
  name,
  design,
  opener,
  label
}: {
  name: string
  /** The prototype that counts for what is searched. */
  design: string
  opener: string
  label: string
}): ComparedScreen {
  const openSearch = async (page: Page): Promise<void> => {
    const sheet = findSheet(page)
    await sheet.getByRole('button', {name: /^Add more/}).click()
    await sheet.getByRole('button', {name: opener, exact: true}).click()
    await sheet.getByRole('searchbox', {name: label, exact: true}).waitFor()
    await sheet.locator('li b, .alx-match').first().waitFor()
  }
  return {
    name,
    design,
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      await openCapture(page)
      await openSearch(page)
    },
    prototypeAddress: '#/capture',
    preparePrototype: openSearch,
    parts: [
      sheetHeadPart,
      {
        name: 'Area of the search',
        app: '.alx-open-form',
        prototype: '.picker',
        below: 'window',
        // How many there are to choose from sets how high it is, and the form
        // above how far it is scrolled.
        leaveOut: ['height', 'space above']
      },
      {
        name: 'Label of the search',
        ...findOnBothSides((page) => page.getByText(label, {exact: true})),
        alongside: 'Area of the search',
        leaveOut: ['width']
      },
      {
        name: 'Search',
        ...findOnBothSides((page) =>
          page.getByRole('searchbox', {name: label, exact: true})
        ),
        below: 'Label of the search'
      },
      {
        name: 'First match',
        app: '.alx-matches li:first-child button',
        prototype: '.picks li:first-child button',
        below: 'Search',
        // The text of the example decides how often it wraps.
        leaveOut: ['height']
      },
      {
        name: 'Title of the first match',
        app: '.alx-matches li:first-child .alx-match-title',
        prototype: '.picks li:first-child b',
        alongside: 'First match',
        leaveOut: ['width', 'height']
      },
      {
        name: 'Text of the first match',
        app: '.alx-matches li:first-child .alx-match-note',
        prototype: '.picks li:first-child small',
        below: 'Title of the first match',
        leaveOut: ['height']
      },
      {
        name: 'Close',
        ...findOnBothSides((page) =>
          findSheet(page).getByRole('button', {name: 'Close', exact: true})
        ),
        below: 'List of the matches'
      },
      {
        name: 'List of the matches',
        app: '.alx-matches',
        prototype: '.picks',
        below: 'Search',
        leaveOut: ['height']
      }
    ]
  }
}
