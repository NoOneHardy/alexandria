import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** An Other Idea, which has no stage. */
export const otherIdeaScreen: ComparedScreen = {
  name: 'other-idea',
  design: 'graduate-an-idea',
  appAddress: ({otherIdea}) => otherIdea,
  prototypeAddress: '#/idea/accordion',
  parts: [
    {
      name: 'Stage card',
      below: 'window',
      app: (page) => page.getByRole('region', {name: 'Stage', exact: true}),
      prototype: 'aside',
      // The Title above it differs on the phone.
      leaveOut: ['space above', 'space inside left']
    },
    {
      name: 'Panel with the Building',
      alongside: 'Stage card',
      ...findOnBothSides('.growth'),
      leaveOut: ['corners']
    },
    {
      name: 'Current stage',
      alongside: 'Panel with the Building',
      app: '.growth .stage-name',
      prototype: '.growth b'
    }
  ]
}
