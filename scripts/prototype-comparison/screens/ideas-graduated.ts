import type {ComparedScreen} from '../compared-screen.ts'
import {chooseIdeaGroup} from './choose-idea-group.ts'
import {choosePrototypeGroup} from './choose-prototype-group.ts'

const GROUP = 'Graduated'

/** The group whose Ideas say where they continue. */
export const ideasGraduatedScreen: ComparedScreen = {
  name: 'ideas-graduated',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: (page, size) => chooseIdeaGroup(page, size, GROUP),
  prototypeAddress: '#/',
  preparePrototype: (page, size) => choosePrototypeGroup(page, size, GROUP),
  parts: [
    {
      name: 'Idea',
      app: '.tiles > li',
      prototype: '.tiles > li',
      below: 'window',
      // The card with the next decision stands above it.
      leaveOut: ['space above', 'height']
    },
    {
      name: 'Line that says where it continues',
      app: (page) =>
        page.locator('.tiles .about').filter({hasText: 'Continues at'}),
      prototype: (page) =>
        page.locator('.tiles .cs1').filter({hasText: 'Continues at'}),
      below: 'window',
      // Where it stands depends on the Ideas before it.
      leaveOut: ['width', 'space above', 'distance from the left']
    }
  ]
}
