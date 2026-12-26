import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** A Shelved Idea, which can only be revived. */
export const shelvedIdeaScreen: ComparedScreen = {
  name: 'shelved-idea',
  design: 'graduate-an-idea',
  appAddress: ({shelvedIdea}) => shelvedIdea,
  prototypeAddress: '#/idea/shelf',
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
    },
    {
      name: 'Revive',
      below: 'Panel with the Building',
      ...findOnBothSides((page) =>
        page.getByRole('button', {name: 'Revive to Explored', exact: true})
      )
    }
  ]
}
