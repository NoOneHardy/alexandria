import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const HELD_SIDEWAYS = 440

const lowerWindow = async (page: Page): Promise<void> => {
  await page.setViewportSize({
    width: page.viewportSize()?.width ?? 0,
    height: HELD_SIDEWAYS
  })
}

/** The form in a window as low as a phone held sideways. */
export const captureLowWindowScreen: ComparedScreen = {
  name: 'capture-low-window',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await lowerWindow(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: lowerWindow,
  parts: [
    sheetHeadPart,
    {
      name: 'Bricks',
      app: '.alx-sheet-header alx-spark-bricks svg',
      prototype: '.bricks > svg',
      alongside: 'Head of the sheet'
    },
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    ...buildFieldParts('Core Statement', {below: 'Title'})
  ]
}
