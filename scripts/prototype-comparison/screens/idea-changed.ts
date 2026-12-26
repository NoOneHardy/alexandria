import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTroubleParts} from './build-trouble-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const shelve = async (page: Page, entry: 'menuitem' | 'button') => {
  await page
    .getByRole('button', {name: 'Move back or shelve', exact: true})
    .click()
  await page.getByRole(entry, {name: 'Shelve Park it.'}).click()
  await page.getByText('so your change was not saved.').waitFor()
}

/** An Agent changed the Idea before the person did. */
export const ideaChangedScreen: ComparedScreen = {
  name: 'idea-changed',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prepareApp: async (page) => {
    const {id, contributions, ...idea} = (await (
      await page.request.get(`/api${new URL(page.url()).pathname}`)
    ).json()) as {id: string; contributions: object[]}
    await page.route('**/shelve', (route) =>
      route.fulfill({
        status: 409,
        json: {type: 'about:blank', title: 'Version conflict', status: 409}
      })
    )
    await page.route(`**/api/ideas/${id}`, (route) =>
      route.fulfill({
        json: {
          ...idea,
          id,
          contributions: [
            ...contributions,
            {
              ...contributions.at(-1),
              kind: 'question-added',
              body: 'Would it still be useful without the first version?',
              agentName: 'Research Agent'
            }
          ]
        }
      })
    )
    await shelve(page, 'menuitem')
    await page.getByText('Research Agent asked a Question').waitFor()
  },
  prototypeAddress: '#/idea/drip',
  preparePrototype: async (page) => {
    await showPrototypeState(page, 'An agent changed the Idea')
    await shelve(page, 'button')
  },
  parts: [
    {
      name: 'Idea Type',
      below: 'window',
      ...findOnBothSides('.kind'),
      leaveOut: ['width']
    },
    ...buildTroubleParts('Idea Type', 'Load the new version')
  ]
}
