import type {Page} from '@playwright/test'
import {getAddMore} from '../../../e2e/get-add-more.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {openCaptureInPrototypeState} from './open-capture-in-prototype-state.ts'
import {findSheet} from './find-sheet.ts'

const findText = (text: string) =>
  findOnBothSides((page: Page) =>
    findSheet(page).getByText(text, {exact: true})
  )

const openMore = async (page: Page): Promise<void> => {
  // Leaving it empty shows an error in the app.
  await page.getByLabel('Title', {exact: true}).fill('Violin')
  await getAddMore(findSheet(page)).click()
}

/** Neither the other Ideas nor the Problems could be loaded. */
export const captureNotLoadedScreen: ComparedScreen = {
  name: 'capture-not-loaded',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route(/\/api\/(ideas|problems)$/, (route) => route.abort())
    await openCapture(page)
    await openMore(page)
  },
  prototypeAddress: '#/',
  preparePrototype: async (page) => {
    await openCaptureInPrototypeState(page, 'The Ideas can’t be loaded')
    await openMore(page)
  },
  parts: [
    {
      name: 'Hint of the Idea Type',
      app: '#capture-idea-type-hint',
      prototype: '#cap-type-h',
      below: 'window'
    },
    {
      name: 'No related Ideas',
      ...findText(
        'The other Ideas can’t be loaded, so similar ones are not shown. You can still capture.'
      ),
      below: 'Hint of the Idea Type'
    },
    {
      name: 'Heading of the Problems',
      ...findOnBothSides((page) =>
        page.getByRole('heading', {name: 'Problems', exact: true})
      ),
      below: 'No related Ideas'
    },
    {
      name: 'No Problems',
      ...findText(
        'The Problems can’t be loaded right now. You can link one later on the Idea’s page.'
      ),
      below: 'Heading of the Problems'
    },
    {
      name: 'No Links',
      ...findText(
        'The other Ideas can’t be loaded right now. You can add Links later on the Idea’s page.'
      ),
      below: 'No Problems'
    }
  ]
}
