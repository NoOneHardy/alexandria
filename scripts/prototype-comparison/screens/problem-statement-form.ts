import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {changeParts} from '../change-parts.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'

export const problemStatementFormScreen: ComparedScreen = {
  name: 'problem-statement-form',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prototypeAddress: '#/problem/p20',
  ...openProblemMenuEntry('Rewrite the statement'),
  parts: [
    // How long the Title and the statement are.
    ...changeParts(buildIdeaFormParts('Rewrite', 'Field'), {
      Form: {leaveOut: ['height', 'space above']}
    }),
    {
      name: 'Field',
      below: 'Label',
      ...findOnBothSides('main form textarea'),
      leaveOut: ['height']
    }
  ]
}
