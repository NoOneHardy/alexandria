import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'

const openForm = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'proposes a new Core Statement'})
    .click()
  await page.getByRole('button', {name: 'Reject …', exact: true}).click()
}

/** The form that rejects a Proposal. */
export const proposalRejectionScreen: ComparedScreen = {
  name: 'proposal-rejection',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: openForm,
  prototypeAddress: '#/idea/pencil',
  preparePrototype: openForm,
  parts: [
    ...buildIdeaFormParts('Reject Proposal', 'Hint').map((part) =>
      part.name === 'Form'
        ? // The Proposal above it differs.
          {...part, leaveOut: ['space above' as const]}
        : part
    ),
    {name: 'Field', below: 'Label', ...findOnBothSides('main form textarea')},
    {
      name: 'Hint',
      below: 'Field',
      app: 'main form .note .text',
      prototype: 'main form .hint',
      leaveOut: ['width']
    }
  ]
}
