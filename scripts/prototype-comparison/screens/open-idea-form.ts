import type {Page} from '@playwright/test'
import {chooseForIdea} from '../../../e2e/choose-for-idea.ts'
import type {ComparedScreen} from '../compared-screen.ts'

/** Opens a form from the menu of an Idea, on both sides. */
export const openIdeaForm = (
  entry: string
): Pick<ComparedScreen, 'prepareApp' | 'preparePrototype'> => ({
  prepareApp: (page) => chooseForIdea(page, entry),
  preparePrototype: async (page: Page) => {
    await page
      .getByRole('button', {name: 'More for this Idea', exact: true})
      .click()
    await page.getByRole('button', {name: entry, exact: true}).click()
  }
})
