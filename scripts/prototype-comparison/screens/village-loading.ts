import type {ComparedScreen} from '../compared-screen.ts'
import {openPrototypeVillageInState} from './open-prototype-village-in-state.ts'

export const villageLoadingScreen: ComparedScreen = {
  name: 'village-loading',
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await page.route('**/api/village', () => undefined)
    await page.goto('/village')
    await page.locator('.skyline').waitFor()
  },
  prototypeAddress: '#/',
  preparePrototype: (page) => openPrototypeVillageInState(page, 'Loading'),
  parts: [
    {name: 'Skyline', app: '.skyline', prototype: '.vsk', below: 'window'},
    {
      name: 'First block',
      app: '.skyline > :nth-child(1)',
      prototype: '.vsk > :nth-child(1)',
      alongside: 'Skyline'
    },
    {
      name: 'Tallest block',
      app: '.skyline > :nth-child(4)',
      prototype: '.vsk > :nth-child(4)',
      alongside: 'Skyline',
      after: 'First block'
    }
  ]
}
