import type {ComparedScreen} from '../compared-screen.ts'
import {showPrototypeState} from './show-prototype-state.ts'

export const problemsLoadingScreen: ComparedScreen = {
  name: 'problems-loading',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await page.route('**/api/problems', () => undefined)
    await page.reload()
    await page.locator('.placeholder-rows').waitFor()
  },
  prototypeAddress: '#/problems',
  preparePrototype: (page) => showPrototypeState(page, 'Loading'),
  parts: [
    {
      name: 'Placeholder of a Problem',
      app: '.placeholder-rows > :nth-child(1)',
      prototype: '.psk > div > :nth-child(1)',
      below: 'window'
    },
    {
      name: 'Last placeholder of a Problem',
      app: '.placeholder-rows > :nth-child(9)',
      prototype: '.psk > div > :nth-child(9)',
      alongside: 'Placeholder of a Problem'
    },
    {
      name: 'Placeholder of the opened Problem',
      app: '.placeholder-detail',
      prototype: '.psk > i',
      below: 'window',
      onlyOn: 'desktop'
    }
  ]
}
