import type {ComparedScreen} from '../compared-screen.ts'
import {showPrototypeState} from './show-prototype-state.ts'

export const ideasLoadingScreen: ComparedScreen = {
  name: 'ideas-loading',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route('**/api/ideas', () => undefined)
    await page.reload()
    await page.locator('.alx-placeholder').first().waitFor()
  },
  prototypeAddress: '#/',
  preparePrototype: (page) => showPrototypeState(page, 'Loading'),
  parts: [
    {
      name: 'Placeholder of the card',
      app: '.lead',
      prototype: '.lead',
      below: 'window',
      leftToIssue: 503
    },
    {
      name: 'Placeholder of an Idea',
      app: '.tiles > :nth-child(1)',
      prototype: '.tiles > :nth-child(1)',
      below: 'Placeholder of the card'
    },
    {
      name: 'Last placeholder of an Idea',
      app: '.tiles > :nth-child(9)',
      prototype: '.tiles > :nth-child(9)',
      alongside: 'Placeholder of an Idea'
    }
  ]
}
