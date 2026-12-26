import type {Page} from '@playwright/test'
import {fillCaptureForm} from '../../../e2e/fill-capture-form.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const fillAsOther = async (page: Page): Promise<void> => {
  await fillCaptureForm(findSheet(page), {
    title: 'Violin',
    coreStatement: 'x',
    ideaType: 'Other'
  })
}

/** For Other, the required parts form a tree instead of bricks. */
export const captureOtherScreen: ComparedScreen = {
  name: 'capture-other',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await fillAsOther(page)
  },
  prototypeAddress: '#/capture',
  preparePrototype: fillAsOther,
  parts: [
    sheetHeadPart,
    {
      name: 'Tree',
      app: '.alx-sheet-header alx-spark-bricks svg',
      prototype: '.bricks > svg',
      alongside: 'Head of the sheet'
    }
  ]
}
