import type {ComparedScreen} from '../compared-screen.ts'
import {chooseIdeaGroup} from './choose-idea-group.ts'
import {choosePrototypeGroup} from './choose-prototype-group.ts'

/** Rows of Ideas that an Agent changed or wants to merge. */
export const ideasMarkedScreen: ComparedScreen = {
  name: 'ideas-marked',
  design: 'graduate-an-idea',
  appAddress: () => '/ideas',
  prepareApp: (page, size) => chooseIdeaGroup(page, size, 'Spark'),
  prototypeAddress: '#/',
  preparePrototype: (page, size) =>
    choosePrototypeGroup(page, size, 'Explored'),
  parts: [
    {
      name: 'Title of a changed Idea',
      app: (page) =>
        page.locator('.tiles .title').filter({has: page.locator('.new')}),
      prototype: (page) =>
        page.locator('.tiles b').filter({has: page.locator('em')}),
      below: 'window',
      // Where it stands depends on the Ideas before it and on its length.
      leaveOut: ['width', 'height', 'distance from the left', 'space above']
    },
    {
      name: 'Mark of a changed Idea',
      app: '.tiles .new',
      prototype: '.tiles em',
      alongside: 'Title of a changed Idea',
      leaveOut: [
        'width',
        'distance from the left',
        'distance from the top of the part beside it'
      ]
    },
    {
      name: 'Reason why an Idea needs the person',
      app: '.tiles .reason',
      prototype: '.tiles .k-question',
      below: 'window',
      // Where it stands depends on the Ideas before it.
      leaveOut: ['width', 'height', 'distance from the left', 'space above']
    },
    {
      name: 'Line for a Merge to decide',
      app: (page) => page.locator('.tiles .about').filter({hasText: 'Merge'}),
      prototype: (page) =>
        page.locator('.tiles .nd').filter({hasText: 'Merge'}),
      below: 'window',
      // The length of the Titles decides where it wraps.
      leaveOut: ['width', 'height', 'distance from the left', 'space above']
    }
  ]
}
