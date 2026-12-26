import type {ComparedScreen} from '../compared-screen.ts'
import {chooseIdeaGroup} from './choose-idea-group.ts'
import {showPrototypeState} from './show-prototype-state.ts'

/** A group without Ideas. In the prototype only "Needs you" can be empty. */
export const ideasEmptyGroupScreen: ComparedScreen = {
  name: 'ideas-empty-group',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: (page, size) => chooseIdeaGroup(page, size, 'Shaped'),
  prototypeAddress: '#/',
  preparePrototype: (page) => showPrototypeState(page, 'Nothing needs you'),
  parts: [
    {
      name: 'Search',
      app: '.search input',
      prototype: '.search input',
      below: 'window',
      // The card with the next decision stands above it.
      leaveOut: ['space above']
    },
    {
      name: 'Message',
      app: '.no-result p',
      prototype: '.empty p',
      below: 'Search',
      leaveOut: ['width']
    }
  ]
}
