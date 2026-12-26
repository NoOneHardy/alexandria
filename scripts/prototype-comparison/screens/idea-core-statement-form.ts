import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openIdeaForm} from './open-idea-form.ts'

export const ideaCoreStatementFormScreen: ComparedScreen = {
  name: 'idea-core-statement-form',
  design: 'graduate-an-idea',
  appAddress: ({exploredIdea}) => exploredIdea,
  prototypeAddress: '#/idea/drip',
  ...openIdeaForm('Rewrite the Core Statement'),
  parts: [
    ...buildIdeaFormParts('Rewrite', 'Field'),
    {name: 'Field', below: 'Label', ...findOnBothSides('main form textarea')}
  ]
}
