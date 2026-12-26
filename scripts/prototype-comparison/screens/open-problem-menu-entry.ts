import type {Page} from '@playwright/test'
import {chooseFromProblemMenu} from '../../../e2e/choose-from-problem-menu.ts'
import type {ComparedScreen} from '../compared-screen.ts'

/** Chooses an entry from the menu of a Problem, on both sides. */
export const openProblemMenuEntry = (
  entry: Parameters<typeof chooseFromProblemMenu>[1]
): Required<Pick<ComparedScreen, 'prepareApp' | 'preparePrototype'>> => ({
  prepareApp: (page) => chooseFromProblemMenu(page, entry),
  preparePrototype: async (page: Page) => {
    await page
      .getByRole('button', {name: 'More for this Problem', exact: true})
      .click()
    await page.getByRole('button', {name: entry, exact: true}).click()
  }
})
