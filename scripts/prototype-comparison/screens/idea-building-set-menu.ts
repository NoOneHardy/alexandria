import type {ComparedScreen} from '../compared-screen.ts'
import {ideaMenuScreen} from './idea-menu.ts'

const REMOVE = 'Remove the Custom Building Set …'

/**
 * What an Idea with a Custom Building Set shows besides the others. The other
 * entries of its menu are compared in `idea-menu`.
 */
export const ideaBuildingSetMenuScreen: ComparedScreen = {
  ...ideaMenuScreen,
  name: 'idea-building-set-menu',
  appAddress: ({buildingSetIdea}) => buildingSetIdea,
  parts: [
    ...ideaMenuScreen.parts.filter(({name}) =>
      ['Button', 'Menu'].includes(name)
    ),
    {
      name: REMOVE,
      alongside: 'Menu',
      app: (page) => page.getByRole('menuitem', {name: REMOVE}),
      prototype: (page) =>
        page.locator('.menu').getByRole('button', {name: REMOVE})
    },
    {
      name: 'Note about a Custom Building Set',
      below: 'window',
      app: '.building-set',
      prototype: '.building-set'
    }
  ]
}
