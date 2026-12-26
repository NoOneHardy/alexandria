import type {Page} from '@playwright/test'
import {openAddProblem} from '../../../e2e/open-add-problem.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildTextPart} from './build-text-part.ts'
import {showPrototypeState} from './show-prototype-state.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

const typeTitle = (page: Page): Promise<void> =>
  page.getByLabel('Title', {exact: true}).fill('Violin')

/** The other Problems could not be loaded, and adding one still works. */
export const addProblemNotLoadedScreen: ComparedScreen = {
  name: 'add-problem-not-loaded',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await page.route('**/api/problems', (route) => route.abort())
    await openAddProblem(page)
    await typeTitle(page)
  },
  prototypeAddress: '#/problems',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'Nothing can be loaded')
    await page.evaluate(() => {
      location.hash = '#/add-problem'
    })
    await typeTitle(page)
  },
  parts: [
    sheetHeadPart,
    buildTextPart(
      'No similar Problems',
      'The other Problems can’t be loaded, so similar ones are not shown. You can still add this one.',
      {below: 'Head of the sheet'}
    )
  ]
}
