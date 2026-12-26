import type {ComparedScreen} from '../compared-screen.ts'

/** An Assumption is Refuted, but a Blocking Question comes first. */
export const refutedLineScreen: ComparedScreen = {
  name: 'refuted-line',
  design: 'graduate-an-idea',
  appAddress: ({blockedIdea}) => blockedIdea,
  prototypeAddress: '#/idea/lendapp',
  parts: [
    {
      name: 'Core Statement',
      below: 'window',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Line',
      below: 'Core Statement',
      app: 'alx-idea-refuted-assumptions .line',
      prototype: '.refline'
    },
    {
      name: 'Icon of the line',
      alongside: 'Line',
      app: 'alx-idea-refuted-assumptions .line svg',
      prototype: '.refline svg'
    },
    {
      name: 'Show',
      alongside: 'Line',
      app: 'alx-idea-refuted-assumptions .line button',
      prototype: '.refline button'
    }
  ]
}
