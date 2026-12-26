import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const waitForTrouble = (page: Page): Promise<void> =>
  page.getByRole('button', {name: 'Load again', exact: true}).waitFor()

/** A change is saved, but the page could not be updated. */
export const ideaNotUpdatedScreen: ComparedScreen = {
  name: 'idea-not-updated',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: async (page) => {
    // Nothing is saved, so that the other screens keep their Core Statement.
    await page.route('**/api/ideas/*/core-statement', async (route) => {
      const idea = await page.request.get(`/api${new URL(page.url()).pathname}`)
      await route.fulfill({
        contentType: 'application/json',
        body: await idea.text()
      })
    })
    await page.route('**/building-set', (route) => route.abort())
    await page
      .getByRole('button', {name: 'More for this Idea', exact: true})
      .click()
    await page
      .getByRole('menuitem', {name: 'Rewrite the Core Statement', exact: true})
      .click()
    await page
      .getByRole('textbox', {name: 'Core Statement', exact: true})
      .fill('A kettle that listens')
    await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
    await waitForTrouble(page)
  },
  prototypeAddress: '#/idea/pencil',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'the page can’t be updated')
    await page
      .getByRole('button', {name: 'More for this Idea', exact: true})
      .click()
    await page
      .getByRole('button', {name: 'Rewrite the Core Statement', exact: true})
      .click()
    await page
      .getByRole('textbox', {name: 'Core Statement', exact: true})
      .fill('A kettle that listens')
    await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
    await waitForTrouble(page)
  },
  parts: [
    {
      name: 'Idea Type',
      below: 'window',
      ...findOnBothSides('.kind'),
      leaveOut: ['width']
    },
    ...buildTroubleParts('Idea Type', 'Load again')
  ]
}
