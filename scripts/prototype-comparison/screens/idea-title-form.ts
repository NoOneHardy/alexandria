import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openIdeaForm} from './open-idea-form.ts'

export const ideaTitleFormScreen: ComparedScreen = {
  name: 'idea-title-form',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prototypeAddress: '#/idea/drip',
  ...openIdeaForm('Rename'),
  parts: [
    ...buildIdeaFormParts('Rename', 'Field'),
    {name: 'Field', below: 'Label', ...findOnBothSides('main form input')},
    {
      name: 'Core Statement',
      below: 'Form',
      app: '.core-statement',
      prototype: '.core',
      leaveOut: ['height']
    }
  ]
}
