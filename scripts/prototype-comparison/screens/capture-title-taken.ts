import type {Page} from '@playwright/test'
import {KETTLE_TITLE} from '../../../e2e/kettle-title.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const typeTitle = async (page: Page, title: string): Promise<void> => {
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByRole('button', {name: 'Look at it', exact: true}).waitFor()
}

/** Another Idea has the Title that is being typed. */
export const captureTitleTakenScreen: ComparedScreen = {
  name: 'capture-title-taken',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await typeTitle(page, KETTLE_TITLE)
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await typeTitle(page, 'Holiday Drip')
  },
  parts: [
    sheetHeadPart,
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    {
      name: 'Line below the Title',
      app: 'alx-title-field .note',
      prototype: '#cap-title-h',
      below: 'Title'
    },
    {
      name: 'Look at it',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Look at it', exact: true})
      ),
      alongside: 'Line below the Title'
    },
    ...buildFieldParts('Core Statement', {below: 'Line below the Title'})
  ]
}
