import type {Page} from '@playwright/test'
import {getAddMore} from '../../../e2e/get-add-more.ts'
import {getLinkTypeButton} from '../../../e2e/get-link-type-button.ts'
import {KETTLE_TITLE} from '../../../e2e/kettle-title.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'

const searchLinkedIdea = async (page: Page, title: string): Promise<void> => {
  const sheet = findSheet(page)
  const search = sheet.getByRole('searchbox')
  const press = (name: string) =>
    sheet.getByRole('button', {name, exact: true}).click()
  await getAddMore(sheet).click()
  await press('Link an Idea')
  await search.fill(title)
  await sheet.locator('.picks button, .alx-match').first().click()
  await getLinkTypeButton(sheet, 'Builds On').click()
  await press('Link another Idea')
  await search.fill(title)
  await sheet.getByText('Already linked', {exact: true}).waitFor()
}

/** A search that finds an Idea that can't be chosen. */
export const captureRefusedMatchScreen: ComparedScreen = {
  name: 'capture-refused-match',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await searchLinkedIdea(page, `${KETTLE_TITLE} ready`)
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await searchLinkedIdea(page, 'Pantry Clock')
  },
  parts: [
    {
      name: 'Idea that is linked already',
      app: '.alx-match',
      prototype: '.picks button',
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'Reason',
      app: '.alx-match-note',
      prototype: '.picks small',
      alongside: 'Idea that is linked already'
    }
  ]
}
