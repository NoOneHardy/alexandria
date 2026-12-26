import type {Page} from '@playwright/test'
import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findSheet} from './find-sheet.ts'
import {serveOneShortTitle} from './serve-one-short-title.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const TOO_LOW_FOR_RELATED_IDEAS = 520

const typeTitle = async (page: Page, title: string): Promise<void> => {
  await page.setViewportSize({
    width: page.viewportSize()?.width ?? 0,
    height: TOO_LOW_FOR_RELATED_IDEAS
  })
  await page.getByLabel('Title', {exact: true}).fill(title)
  await findSheet(page).getByRole('button', {name: '1 related Idea'}).waitFor()
}

/** The related Ideas are out of sight, so the head says how many there are. */
export const captureRelatedIdeasBelowScreen: ComparedScreen = {
  name: 'capture-related-ideas-below',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await serveOneShortTitle(page, 'Violin')
    await openCapture(page)
    await typeTitle(page, 'Violin stand')
  },
  prototypeAddress: '#/capture',
  preparePrototype: async (page) => {
    await typeTitle(page, 'Accordion')
  },
  parts: [
    sheetHeadPart,
    {
      name: 'Related Ideas out of sight',
      app: '.alx-sheet-jump',
      prototype: '.jump',
      alongside: 'Head of the sheet'
    },
    {
      name: 'Icon of the related Ideas out of sight',
      app: '.alx-sheet-jump svg',
      prototype: '.jump svg',
      alongside: 'Related Ideas out of sight'
    }
  ]
}
