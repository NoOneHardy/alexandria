import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import {sheetHeadPart} from './sheet-head-part.ts'
import {findSheet} from './find-sheet.ts'

/** A search in the capture form for something to link. */
export function buildSearchScreen({
  name,
  opener,
  label
}: {
  name: string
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
    design: 'capture-an-idea',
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
        below: 'Head of the sheet',
        leftToIssue: 559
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
      }
    ]
  }
}
