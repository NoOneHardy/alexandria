import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'

export const problemTitleFormScreen: ComparedScreen = {
  name: 'problem-title-form',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prototypeAddress: '#/problem/p20',
  ...openProblemMenuEntry('Rename'),
  parts: [
    ...buildIdeaFormParts('Rename', 'Field'),
    {name: 'Field', below: 'Label', ...findOnBothSides('main form input')},
    {
      name: 'Statement',
      below: 'Form',
      app: '.statement',
      prototype: '.pstate',
      leaveOut: ['height']
    }
  ]
}
