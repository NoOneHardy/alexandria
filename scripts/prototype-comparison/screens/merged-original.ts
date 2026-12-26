import type {ComparedScreen} from '../compared-screen.ts'

/** One that was merged into another Idea and can no longer be changed. */
export const mergedOriginalScreen: ComparedScreen = {
  name: 'merged-original',
  design: 'merge-ideas',
  appAddress: ({mergedOriginal}) => mergedOriginal,
  prototypeAddress: '#/idea/plantswap',
  parts: [
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height', 'space above']
    },
    {
      name: 'What became of it',
      below: 'Core Statement',
      app: '.merged',
      prototype: '.head .info'
    },
    {
      name: 'Link to the new Idea',
      alongside: 'What became of it',
      app: '.merged a',
      prototype: '.head .info a'
    }
  ]
}
