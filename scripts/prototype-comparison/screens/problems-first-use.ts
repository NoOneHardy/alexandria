import type {Locator, Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProblemsNoticeParts} from './build-problems-notice-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const getAddButton = (page: Page): Locator =>
  page.getByRole('main').getByText('Add a Problem', {exact: true})

export const problemsFirstUseScreen: ComparedScreen = {
  name: 'problems-first-use',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await page.route('**/api/problems', (route) => route.fulfill({json: []}))
    await page.reload()
    await page.locator('.alx-notice').waitFor()
  },
  prototypeAddress: '#/problems',
  preparePrototype: (page) => showPrototypeState(page, 'First use'),
  parts: [
    ...buildProblemsNoticeParts('Add a Problem', getAddButton),
    {
      name: 'Icon of Add a Problem',
      ...findOnBothSides((page) => getAddButton(page).locator('svg')),
      alongside: 'Add a Problem'
    }
  ]
}
