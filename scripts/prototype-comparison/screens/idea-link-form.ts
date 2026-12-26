import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'

const prepare = async (page: Page): Promise<void> => {
  await openIdeaRow(page, 'Links')
  await page
    .getByRole('button', {name: 'Link another Idea', exact: true})
    .click()
  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
  await page.getByRole('alert').waitFor()
}

/** The form for a Link, sent without an Idea. */
export const ideaLinkFormScreen: ComparedScreen = {
  name: 'idea-link-form',
  design: 'graduate-an-idea',
  appAddress: ({partsIdea}) => partsIdea,
  prepareApp: prepare,
  prototypeAddress: '#/idea/pantry',
  preparePrototype: prepare,
  parts: [
    ...buildIdeaFormParts('Add Link', 'Error').map((part): ComparedPart =>
      part.name === 'Form' ? {...part, leaveOut: ['space above']} : part
    ),
    {
      name: 'Kind of the Link',
      below: 'Label',
      ...findOnBothSides('main form select')
    },
    {
      name: 'Label of the Idea',
      below: 'Kind of the Link',
      ...findOnBothSides('main form label >> nth=1')
    },
    {
      name: 'Idea',
      below: 'Label of the Idea',
      ...findOnBothSides('main form select >> nth=1')
    },
    {
      name: 'Error',
      below: 'Idea',
      app: 'main form .note .text',
      prototype: 'main form .err',
      leaveOut: ['width']
    }
  ]
}
