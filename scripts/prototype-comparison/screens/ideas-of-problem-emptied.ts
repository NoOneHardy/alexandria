import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {ideasOfProblemScreen} from './ideas-of-problem.ts'

const unlinkEveryIdea = async (page: Page): Promise<void> => {
  await page.unroute('**/api/ideas')
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as object[]
    await route.fulfill({
      response,
      json: ideas.map((idea) => ({...idea, problems: []}))
    })
  })
  await page.getByRole('link', {name: 'Tea-minded kettle'}).click()
  await page.waitForURL('**/ideas/*')
  await page.goBack()
  await page.locator('.no-result').waitFor()
}

// Its filter also offers the Problems that no Idea is linked to.
const chooseProblemWithoutIdeas = async (
  page: Page,
  size: 'desktop' | 'phone'
): Promise<void> => {
  const filter = page.getByRole('combobox', {
    name: 'Filter by Problem',
    exact: true
  })
  if (size === 'phone' && !(await filter.isVisible())) {
    await page.getByRole('button', {name: /^Filters/}).click()
  }
  await filter.selectOption('Bored on the train')
  await filter.blur()
  await page.locator('.empty').waitFor()
}

/** The Ideas of a Problem once the last of them was unlinked. */
export const ideasOfProblemEmptiedScreen: ComparedScreen = {
  ...ideasOfProblemScreen,
  name: 'ideas-of-problem-emptied',
  prepareApp: async (page, size) => {
    await ideasOfProblemScreen.prepareApp?.(page, size)
    await unlinkEveryIdea(page)
  },
  preparePrototype: async (page, size) => {
    await ideasOfProblemScreen.preparePrototype?.(page, size)
    await chooseProblemWithoutIdeas(page, size)
  },
  parts: [
    {
      name: 'Title',
      below: 'window',
      ...findOnBothSides('main h1'),
      leaveOut: ['width', 'height']
    },
    {
      name: 'Text',
      below: 'window',
      app: '.no-result p',
      prototype: '.empty p',
      // The Titles above it may wrap.
      leaveOut: ['width', 'height', 'space above']
    },
    {
      name: 'Way back',
      below: 'Text',
      app: '.no-result .alx-button',
      prototype: '.empty .btn'
    }
  ]
}
