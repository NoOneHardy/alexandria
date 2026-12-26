import type {ComparedScreen} from '../compared-screen.ts'

/** A new Idea that names the ones it was merged from. */
export const mergedIdeaScreen: ComparedScreen = {
  name: 'merged-idea',
  design: 'merge-ideas',
  appAddress: ({mergedIdea}) => mergedIdea,
  prototypeAddress: '#/idea/plantsit',
  parts: [
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Merged from',
      below: 'Core Statement',
      app: '.merged-from b',
      prototype: '.born b',
      leaveOut: ['width', 'height', 'space above']
    },
    {
      name: 'First original',
      below: 'Core Statement',
      app: '.merged-from a',
      prototype: '.born a',
      // The prototype's example was also changed by an Agent.
      leaveOut: ['space above']
    },
    {
      name: 'Second original',
      alongside: 'First original',
      after: 'First original',
      app: '.merged-from li:last-child a',
      prototype: '.born li:last-child a',
      leaveOut: ['width']
    }
  ]
}
