import type {Page} from '@playwright/test'
import {getAddMore} from '../../../e2e/get-add-more.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'

const searchInVain = async (page: Page): Promise<void> => {
  const sheet = findSheet(page)
  await getAddMore(sheet).click()
  await sheet.getByRole('button', {name: 'Link an Idea', exact: true}).click()
  await sheet.getByRole('searchbox').fill('zzz')
}

/** A search that finds nothing. */
export const captureNoMatchScreen: ComparedScreen = {
  name: 'capture-no-match',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await searchInVain(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: searchInVain,
  parts: [
    {
      name: 'Search',
      ...findOnBothSides((page) => findSheet(page).getByRole('searchbox')),
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'Nothing found',
      ...findOnBothSides((page) =>
        page.getByText('No Idea matches “zzz”.', {exact: true})
      ),
      below: 'Search'
    },
    {
      name: 'Close',
      ...findOnBothSides((page) =>
        findSheet(page).getByRole('button', {name: 'Close', exact: true})
      ),
      below: 'Nothing found'
    }
  ]
}
